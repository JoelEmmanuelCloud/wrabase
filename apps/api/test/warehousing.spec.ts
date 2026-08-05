import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { prisma } from "@wrabase/db";
import { createTestApp } from "./utils/test-app";
import { createTenantFixture, ownerPrisma, type TenantFixture } from "./utils/tenant-fixture";

describe("Warehousing", () => {
  let app: INestApplication;
  let fixture: TenantFixture;
  let adminCookie: string;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await ownerPrisma.$disconnect();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    fixture = await createTenantFixture("warehousing-test");
    adminCookie = fixture.sessionCookie(fixture.adminUserId, "admin");
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  async function receiveAndAllocate(qty: number, productId = "WIDGET-1") {
    const receipt = await request(app.getHttpServer())
      .post("/receipts")
      .set("Cookie", adminCookie)
      .send({ tenantCustomerId: fixture.customerId })
      .expect(201);
    const receiptId = receipt.body.id as string;

    await request(app.getHttpServer()).post(`/receipts/${receiptId}/arrive`).set("Cookie", adminCookie).expect(201);

    await request(app.getHttpServer())
      .post(`/receipts/${receiptId}/allocate`)
      .set("Cookie", adminCookie)
      .send({ items: [{ productId, locationId: fixture.locationId, qty }] })
      .expect(201);

    await request(app.getHttpServer()).post(`/receipts/${receiptId}/complete`).set("Cookie", adminCookie).expect(201);

    return receiptId;
  }

  it("takes a receipt from draft through allocation to completion", async () => {
    const receiptId = await receiveAndAllocate(100);

    const detail = await request(app.getHttpServer()).get(`/receipts/${receiptId}`).set("Cookie", adminCookie).expect(200);
    expect(detail.body.state).toBe("done");
    expect(detail.body.storedItems).toHaveLength(1);
    expect(detail.body.storedItems[0].qty).toBe("100");
  });

  it("dispatches a partial quantity, then returns some of it to stock", async () => {
    const receiptId = await receiveAndAllocate(100);

    const dispatch = await request(app.getHttpServer())
      .post("/dispatches")
      .set("Cookie", adminCookie)
      .send({
        tenantCustomerId: fixture.customerId,
        dispatchType: "partial",
        sourceLines: [{ receiptPickingId: receiptId, productId: "WIDGET-1", qty: 40 }],
      })
      .expect(201);
    const dispatchId = dispatch.body.id as string;

    await request(app.getHttpServer())
      .post(`/dispatches/${dispatchId}/dispatch`)
      .set("Cookie", adminCookie)
      .set("Idempotency-Key", "dispatch-key-1")
      .expect(201);

    const afterDispatch = await request(app.getHttpServer()).get(`/receipts/${receiptId}`).set("Cookie", adminCookie).expect(200);
    expect(afterDispatch.body.storedItems[0].qty).toBe("60");

    await request(app.getHttpServer())
      .post(`/dispatches/${dispatchId}/return-to-stock`)
      .set("Cookie", adminCookie)
      .set("Idempotency-Key", "return-key-1")
      .send({ lines: [{ receiptPickingId: receiptId, productId: "WIDGET-1", locationId: fixture.locationId, qty: 15 }] })
      .expect(201);

    const afterReturn = await request(app.getHttpServer()).get(`/receipts/${receiptId}`).set("Cookie", adminCookie).expect(200);
    expect(afterReturn.body.storedItems[0].qty).toBe("75");
  });

  it("rejects returning more than was dispatched and not yet returned", async () => {
    const receiptId = await receiveAndAllocate(100);
    const dispatch = await request(app.getHttpServer())
      .post("/dispatches")
      .set("Cookie", adminCookie)
      .send({
        tenantCustomerId: fixture.customerId,
        dispatchType: "partial",
        sourceLines: [{ receiptPickingId: receiptId, productId: "WIDGET-1", qty: 40 }],
      })
      .expect(201);
    const dispatchId = dispatch.body.id as string;
    await request(app.getHttpServer())
      .post(`/dispatches/${dispatchId}/dispatch`)
      .set("Cookie", adminCookie)
      .set("Idempotency-Key", "dispatch-key-2")
      .expect(201);

    await request(app.getHttpServer())
      .post(`/dispatches/${dispatchId}/return-to-stock`)
      .set("Cookie", adminCookie)
      .set("Idempotency-Key", "return-key-2")
      .send({ lines: [{ receiptPickingId: receiptId, productId: "WIDGET-1", locationId: fixture.locationId, qty: 41 }] })
      .expect(400);
  });

  it("requires an Idempotency-Key header to dispatch", async () => {
    const receiptId = await receiveAndAllocate(50);
    const dispatch = await request(app.getHttpServer())
      .post("/dispatches")
      .set("Cookie", adminCookie)
      .send({
        tenantCustomerId: fixture.customerId,
        dispatchType: "full",
        sourceLines: [{ receiptPickingId: receiptId, productId: "WIDGET-1", qty: 50 }],
      })
      .expect(201);

    await request(app.getHttpServer()).post(`/dispatches/${dispatch.body.id}/dispatch`).set("Cookie", adminCookie).expect(400);
  });

  it("undoes storage of a partial quantity and rejects undoing more than is stored", async () => {
    const receiptId = await receiveAndAllocate(50);
    const storedItem = await fixture.queryAsTenant((tx) => tx.storedItem.findFirstOrThrow({ where: { receiptId } }));

    await request(app.getHttpServer())
      .post(`/receipts/${receiptId}/undo-storage`)
      .set("Cookie", adminCookie)
      .set("Idempotency-Key", "undo-key-1")
      .send({ lines: [{ storedItemId: storedItem.id, qty: 20 }] })
      .expect(201);

    const afterUndo = await request(app.getHttpServer()).get(`/receipts/${receiptId}`).set("Cookie", adminCookie).expect(200);
    expect(afterUndo.body.storedItems[0].qty).toBe("30");

    await request(app.getHttpServer())
      .post(`/receipts/${receiptId}/undo-storage`)
      .set("Cookie", adminCookie)
      .set("Idempotency-Key", "undo-key-2")
      .send({ lines: [{ storedItemId: storedItem.id, qty: 999 }] })
      .expect(400);
  });
});

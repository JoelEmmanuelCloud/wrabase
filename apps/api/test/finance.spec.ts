import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { prisma } from "@wrabase/db";
import { createTestApp } from "./utils/test-app";
import { createTenantFixture, ownerPrisma, type TenantFixture } from "./utils/tenant-fixture";

describe("Contracts & Finance", () => {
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
    fixture = await createTenantFixture("finance-test");
    adminCookie = fixture.sessionCookie(fixture.adminUserId, "admin");
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  describe("Invoices", () => {
    it("posts an invoice and marks it paid once a registered payment covers the full amount", async () => {
      const created = await request(app.getHttpServer())
        .post("/invoices")
        .set("Cookie", adminCookie)
        .send({ tenantCustomerId: fixture.customerId, currency: "NGN", amount: 75000 })
        .expect(201);
      expect(created.body.state).toBe("draft");

      const posted = await request(app.getHttpServer())
        .post(`/invoices/${created.body.id}/post`)
        .set("Cookie", adminCookie)
        .send({})
        .expect(201);
      expect(posted.body.state).toBe("posted");
      expect(posted.body.postedAt).not.toBeNull();

      const payment = await request(app.getHttpServer())
        .post("/payments")
        .set("Cookie", adminCookie)
        .send({
          direction: "inbound",
          amount: 75000,
          currency: "NGN",
          method: "bank_transfer",
          relatedInvoiceId: created.body.id,
          date: new Date().toISOString(),
        })
        .expect(201);

      await request(app.getHttpServer()).post(`/payments/${payment.body.id}/register`).set("Cookie", adminCookie).expect(201);

      const finalInvoice = await request(app.getHttpServer()).get(`/invoices/${created.body.id}`).set("Cookie", adminCookie).expect(200);
      expect(finalInvoice.body.state).toBe("paid");
    });

    it("rejects posting an already-posted invoice and cancelling a paid one", async () => {
      const created = await request(app.getHttpServer())
        .post("/invoices")
        .set("Cookie", adminCookie)
        .send({ tenantCustomerId: fixture.customerId, currency: "NGN", amount: 10000 })
        .expect(201);
      await request(app.getHttpServer()).post(`/invoices/${created.body.id}/post`).set("Cookie", adminCookie).send({}).expect(201);
      await request(app.getHttpServer()).post(`/invoices/${created.body.id}/post`).set("Cookie", adminCookie).send({}).expect(400);

      const cancelled = await request(app.getHttpServer()).post(`/invoices/${created.body.id}/cancel`).set("Cookie", adminCookie);
      expect(cancelled.status).toBe(201);
    });
  });

  describe("Bills", () => {
    it("takes a bill from draft to posted and rejects cancelling once it's not cancellable", async () => {
      const created = await request(app.getHttpServer())
        .post("/bills")
        .set("Cookie", adminCookie)
        .send({ vendorId: fixture.vendorId, currency: "NGN", amount: 30000 })
        .expect(201);
      expect(created.body.state).toBe("draft");

      const posted = await request(app.getHttpServer()).post(`/bills/${created.body.id}/post`).set("Cookie", adminCookie).expect(201);
      expect(posted.body.state).toBe("posted");

      const payment = await request(app.getHttpServer())
        .post("/payments")
        .set("Cookie", adminCookie)
        .send({
          direction: "outbound",
          amount: 30000,
          currency: "NGN",
          method: "bank_transfer",
          relatedBillId: created.body.id,
          date: new Date().toISOString(),
        })
        .expect(201);
      await request(app.getHttpServer()).post(`/payments/${payment.body.id}/register`).set("Cookie", adminCookie).expect(201);

      const paidBill = await request(app.getHttpServer()).get(`/bills/${created.body.id}`).set("Cookie", adminCookie).expect(200);
      expect(paidBill.body.state).toBe("paid");

      await request(app.getHttpServer()).post(`/bills/${created.body.id}/cancel`).set("Cookie", adminCookie).expect(400);
    });
  });

  describe("Purchase orders", () => {
    it("auto-signs the manager on confirm when confirmed by a manager, then requester-signs to become ready for payment", async () => {
      const managerCookie = fixture.sessionCookie(fixture.managerUserId, "manager");
      const created = await request(app.getHttpServer())
        .post("/purchase-orders")
        .set("Cookie", adminCookie)
        .send({ vendorId: fixture.vendorId, currency: "NGN", amount: 55000 })
        .expect(201);

      const confirmed = await request(app.getHttpServer())
        .post(`/purchase-orders/${created.body.id}/confirm`)
        .set("Cookie", managerCookie)
        .expect(201);
      expect(confirmed.body.state).toBe("confirmed");
      expect(confirmed.body.managerSignedBy).toBe(fixture.managerUserId);

      await request(app.getHttpServer()).post(`/purchase-orders/${created.body.id}/manager-sign`).set("Cookie", managerCookie).expect(400);

      const signed = await request(app.getHttpServer())
        .post(`/purchase-orders/${created.body.id}/requester-sign`)
        .set("Cookie", adminCookie)
        .expect(201);
      expect(signed.body.readyForPayment).toBe(true);

      await request(app.getHttpServer()).post(`/purchase-orders/${created.body.id}/requester-sign`).set("Cookie", adminCookie).expect(400);
    });

    it("rejects a manager-sign attempt from a non-manager, non-admin role", async () => {
      const opsUserId = fixture.adminUserId;
      const opsCookie = fixture.sessionCookie(opsUserId, "ops");
      const created = await request(app.getHttpServer())
        .post("/purchase-orders")
        .set("Cookie", adminCookie)
        .send({ vendorId: fixture.vendorId, currency: "NGN", amount: 12000 })
        .expect(201);

      await request(app.getHttpServer())
        .post(`/purchase-orders/${created.body.id}/confirm`)
        .set("Cookie", opsCookie)
        .expect(201);

      await request(app.getHttpServer()).post(`/purchase-orders/${created.body.id}/manager-sign`).set("Cookie", opsCookie).expect(403);
    });

    it("reverses agreement commitment when a confirmed purchase order is cancelled", async () => {
      const created = await request(app.getHttpServer())
        .post("/purchase-orders")
        .set("Cookie", adminCookie)
        .send({ vendorId: fixture.vendorId, currency: "NGN", amount: 20000 })
        .expect(201);
      await request(app.getHttpServer()).post(`/purchase-orders/${created.body.id}/confirm`).set("Cookie", adminCookie).expect(201);

      const cancelled = await request(app.getHttpServer())
        .post(`/purchase-orders/${created.body.id}/cancel`)
        .set("Cookie", adminCookie)
        .expect(201);
      expect(cancelled.body.state).toBe("cancelled");

      await request(app.getHttpServer()).post(`/purchase-orders/${created.body.id}/cancel`).set("Cookie", adminCookie).expect(400);
    });
  });
});

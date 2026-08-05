import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { prisma } from "@wrabase/db";
import { createTestApp } from "./utils/test-app";
import { createTenantFixture, ownerPrisma, type TenantFixture } from "./utils/tenant-fixture";

describe("Cases", () => {
  let app: INestApplication;
  let fixture: TenantFixture;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    await ownerPrisma.$disconnect();
    await prisma.$disconnect();
  });

  beforeEach(async () => {
    fixture = await createTenantFixture("cases-test");
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  async function createTemplate(
    memoType: string,
    cookie: string,
    options?: { stage1Approvers?: { resolutionType: string }[] },
  ): Promise<string> {
    const createRes = await request(app.getHttpServer())
      .post("/workflow-templates")
      .set("Cookie", cookie)
      .send({ businessLine: "internal_request", memoType, name: `${memoType} test`, active: true })
      .expect(201);
    const templateId = createRes.body.id as string;

    await request(app.getHttpServer())
      .patch(`/workflow-templates/${templateId}`)
      .set("Cookie", cookie)
      .send({
        name: `${memoType} test`,
        active: true,
        stages: [
          {
            sequence: 1,
            stageType: "normal",
            slaDays: 20,
            approvers: options?.stage1Approvers ?? [],
            documentRequirements: [],
            invoiceRequirements: [],
            subStages: [],
          },
          {
            sequence: 2,
            stageType: "closed",
            slaDays: 1,
            approvers: [],
            documentRequirements: [],
            invoiceRequirements: [],
            subStages: [],
          },
        ],
      })
      .expect(200);

    return templateId;
  }

  it("increments case codes correctly across multiple cases in the same department, even when different templates have no department of their own (regression: FIN0001-00 collision bug)", async () => {
    const adminCookie = fixture.sessionCookie(fixture.adminUserId, "admin");
    const templateA = await createTemplate("internal_memo", adminCookie);
    const templateB = await createTemplate("leave", adminCookie);

    const codes: string[] = [];
    for (const templateId of [templateA, templateB, templateA]) {
      const res = await request(app.getHttpServer())
        .post("/cases")
        .set("Cookie", adminCookie)
        .send({ templateId, departmentId: fixture.departmentId })
        .expect(201);
      codes.push(res.body.code as string);
    }

    expect(codes).toEqual(["OPS0001-00", "OPS0002-00", "OPS0003-00"]);
    expect(new Set(codes).size).toBe(3);
  });

  it("takes a case from creation through approval to closed, recording stage and routing history", async () => {
    const adminCookie = fixture.sessionCookie(fixture.adminUserId, "admin");
    const templateId = await createTemplate("internal_memo", adminCookie);

    const created = await request(app.getHttpServer())
      .post("/cases")
      .set("Cookie", adminCookie)
      .send({ templateId, departmentId: fixture.departmentId })
      .expect(201);
    expect(created.body.state).toBe("in_progress");
    expect(created.body.currentStage.stageType).toBe("normal");

    const approved = await request(app.getHttpServer())
      .post(`/cases/${created.body.id}/approve`)
      .set("Cookie", adminCookie)
      .send({})
      .expect(201);
    expect(approved.body.state).toBe("closed");
    expect(approved.body.currentStage.stageType).toBe("closed");

    const detail = await request(app.getHttpServer())
      .get(`/cases/${created.body.id}`)
      .set("Cookie", adminCookie)
      .expect(200);
    expect(detail.body.stageInstances).toHaveLength(2);
    expect(detail.body.stageInstances[0].outcome).toBe("approved");
    expect(detail.body.stageInstances[1].exitedAt).toBeNull();
  });

  it("rejects approval from a caller who isn't an authorized approver for the stage", async () => {
    const adminCookie = fixture.sessionCookie(fixture.adminUserId, "admin");
    const managerCookie = fixture.sessionCookie(fixture.managerUserId, "manager");
    const templateId = await createTemplate("internal_memo", adminCookie);

    const created = await request(app.getHttpServer())
      .post("/cases")
      .set("Cookie", adminCookie)
      .send({ templateId, departmentId: fixture.departmentId })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/cases/${created.body.id}/approve`)
      .set("Cookie", managerCookie)
      .send({})
      .expect(403);
  });

  it("auto-signs the manager on approval by the department manager for an expense memo type, then marks ready for payment once the requester signs", async () => {
    const adminCookie = fixture.sessionCookie(fixture.adminUserId, "admin");
    const managerCookie = fixture.sessionCookie(fixture.managerUserId, "manager");
    const templateId = await createTemplate("payment", adminCookie, {
      stage1Approvers: [{ resolutionType: "department_manager" }],
    });

    const created = await request(app.getHttpServer())
      .post("/cases")
      .set("Cookie", adminCookie)
      .send({ templateId, departmentId: fixture.departmentId })
      .expect(201);
    expect(created.body.requesterUserId).toBe(fixture.adminUserId);

    const approved = await request(app.getHttpServer())
      .post(`/cases/${created.body.id}/approve`)
      .set("Cookie", managerCookie)
      .send({})
      .expect(201);
    expect(approved.body.managerSignedBy).toBe(fixture.managerUserId);
    expect(approved.body.readyForPayment).toBe(false);

    const signed = await request(app.getHttpServer())
      .post(`/cases/${created.body.id}/requester-sign`)
      .set("Cookie", adminCookie)
      .expect(201);
    expect(signed.body.requesterSignedBy).toBe(fixture.adminUserId);
    expect(signed.body.readyForPayment).toBe(true);

    const queue = await request(app.getHttpServer())
      .get("/payment-queue?type=expense")
      .set("Cookie", adminCookie)
      .expect(200);
    expect((queue.body as { id: string }[]).map((c) => c.id)).toContain(created.body.id as string);
  });
});

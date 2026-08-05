import { INestApplication } from "@nestjs/common";
import request from "supertest";
import { prisma } from "@wrabase/db";
import { createTestApp } from "./utils/test-app";
import { createTenantFixture, ownerPrisma, type TenantFixture } from "./utils/tenant-fixture";

describe("Workflow Templates", () => {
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
    fixture = await createTenantFixture("wftpl-test");
    adminCookie = fixture.sessionCookie(fixture.adminUserId, "admin");
  });

  afterEach(async () => {
    await fixture.cleanup();
  });

  async function createBareTemplate(memoType = "internal_memo") {
    const res = await request(app.getHttpServer())
      .post("/workflow-templates")
      .set("Cookie", adminCookie)
      .send({ businessLine: "internal_request", memoType, name: `${memoType} template`, active: true })
      .expect(201);
    return res.body.id as string;
  }

  it("creates a template with nested stages, approvers, document requirements, and sub-stages", async () => {
    const templateId = await createBareTemplate();

    const patched = await request(app.getHttpServer())
      .patch(`/workflow-templates/${templateId}`)
      .set("Cookie", adminCookie)
      .send({
        name: "internal_memo template",
        active: true,
        stages: [
          {
            sequence: 1,
            stageType: "normal",
            slaDays: 20,
            approvers: [{ resolutionType: "department_manager" }],
            documentRequirements: [{ name: "Signed form", required: true }],
            invoiceRequirements: [],
            subStages: [
              {
                name: "Peer review",
                sequence: 1,
                approvers: [{ resolutionType: "named_user", userId: fixture.managerUserId }],
              },
            ],
          },
          { sequence: 2, stageType: "closed", slaDays: 1, approvers: [], documentRequirements: [], invoiceRequirements: [], subStages: [] },
        ],
      })
      .expect(200);

    expect(patched.body.Stage).toHaveLength(2);
    const [stage1, stage2] = patched.body.Stage;
    expect(stage1.stageType).toBe("normal");
    expect(stage1.StageApprover).toHaveLength(1);
    expect(stage1.StageApprover[0].resolutionType).toBe("department_manager");
    expect(stage1.StageDocumentRequirement).toHaveLength(1);
    expect(stage1.StageDocumentRequirement[0].name).toBe("Signed form");
    expect(stage1.SubStage).toHaveLength(1);
    expect(stage1.SubStage[0].approvers).toHaveLength(1);
    expect(stage1.SubStage[0].approvers[0].userId).toBe(fixture.managerUserId);
    expect(stage2.stageType).toBe("closed");
  });

  it("preserves ids on update and deletes items omitted from the submitted array", async () => {
    const templateId = await createBareTemplate();

    const created = await request(app.getHttpServer())
      .patch(`/workflow-templates/${templateId}`)
      .set("Cookie", adminCookie)
      .send({
        name: "internal_memo template",
        active: true,
        stages: [
          {
            sequence: 1,
            stageType: "normal",
            slaDays: 20,
            approvers: [],
            documentRequirements: [{ name: "Doc A", required: true }],
            invoiceRequirements: [],
            subStages: [],
          },
          { sequence: 2, stageType: "closed", slaDays: 1, approvers: [], documentRequirements: [], invoiceRequirements: [], subStages: [] },
        ],
      })
      .expect(200);

    const stage1Id = created.body.Stage[0].id as string;
    const stage2Id = created.body.Stage[1].id as string;
    const docRequirementId = created.body.Stage[0].StageDocumentRequirement[0].id as string;

    const updated = await request(app.getHttpServer())
      .patch(`/workflow-templates/${templateId}`)
      .set("Cookie", adminCookie)
      .send({
        name: "internal_memo template",
        active: true,
        stages: [
          {
            id: stage1Id,
            sequence: 1,
            stageType: "normal",
            slaDays: 20,
            branchCondition: { yesSkipsStageId: stage2Id },
            approvers: [],
            documentRequirements: [],
            invoiceRequirements: [],
            subStages: [],
          },
          { id: stage2Id, sequence: 2, stageType: "closed", slaDays: 1, approvers: [], documentRequirements: [], invoiceRequirements: [], subStages: [] },
        ],
      })
      .expect(200);

    expect(updated.body.Stage).toHaveLength(2);
    expect(updated.body.Stage[0].id).toBe(stage1Id);
    expect(updated.body.Stage[1].id).toBe(stage2Id);
    expect(updated.body.Stage[0].branchCondition).toEqual({ yesSkipsStageId: stage2Id });
    expect(updated.body.Stage[0].StageDocumentRequirement).toHaveLength(0);

    const orphanCheck = await fixture.queryAsTenant((tx) => tx.stageDocumentRequirement.findUnique({ where: { id: docRequirementId } }));
    expect(orphanCheck).toBeNull();
  });

  it("rejects an update whose highest-sequence stage isn't closed", async () => {
    const templateId = await createBareTemplate();

    await request(app.getHttpServer())
      .patch(`/workflow-templates/${templateId}`)
      .set("Cookie", adminCookie)
      .send({
        name: "internal_memo template",
        active: true,
        stages: [{ sequence: 1, stageType: "normal", slaDays: 20, approvers: [], documentRequirements: [], invoiceRequirements: [], subStages: [] }],
      })
      .expect(400);
  });

  it("clones a template with its stages, approvers, and remapped branch conditions", async () => {
    const templateId = await createBareTemplate();
    const built = await request(app.getHttpServer())
      .patch(`/workflow-templates/${templateId}`)
      .set("Cookie", adminCookie)
      .send({
        name: "internal_memo template",
        active: true,
        stages: [
          {
            sequence: 1,
            stageType: "normal",
            slaDays: 20,
            approvers: [{ resolutionType: "department_manager" }],
            documentRequirements: [],
            invoiceRequirements: [],
            subStages: [],
          },
          { sequence: 2, stageType: "closed", slaDays: 1, approvers: [], documentRequirements: [], invoiceRequirements: [], subStages: [] },
        ],
      })
      .expect(200);
    const originalStage1Id = built.body.Stage[0].id as string;
    const originalStage2Id = built.body.Stage[1].id as string;
    await request(app.getHttpServer())
      .patch(`/workflow-templates/${templateId}`)
      .set("Cookie", adminCookie)
      .send({
        name: "internal_memo template",
        active: true,
        stages: [
          {
            id: originalStage1Id,
            sequence: 1,
            stageType: "normal",
            slaDays: 20,
            branchCondition: { yesSkipsStageId: originalStage2Id },
            approvers: [{ resolutionType: "department_manager" }],
            documentRequirements: [],
            invoiceRequirements: [],
            subStages: [],
          },
          { id: originalStage2Id, sequence: 2, stageType: "closed", slaDays: 1, approvers: [], documentRequirements: [], invoiceRequirements: [], subStages: [] },
        ],
      })
      .expect(200);

    const cloned = await request(app.getHttpServer())
      .post(`/workflow-templates/${templateId}/clone`)
      .set("Cookie", adminCookie)
      .send({ name: "Cloned template" })
      .expect(201);

    expect(cloned.body.id).not.toBe(templateId);
    expect(cloned.body.name).toBe("Cloned template");
    expect(cloned.body.Stage).toHaveLength(2);
    const [clonedStage1, clonedStage2] = cloned.body.Stage;
    expect(clonedStage1.id).not.toBe(originalStage1Id);
    expect(clonedStage2.id).not.toBe(originalStage2Id);
    expect(clonedStage1.StageApprover).toHaveLength(1);
    expect(clonedStage1.StageApprover[0].resolutionType).toBe("department_manager");
    expect(clonedStage1.branchCondition).toEqual({ yesSkipsStageId: clonedStage2.id });
  });
});

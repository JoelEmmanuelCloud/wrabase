import { randomUUID } from "node:crypto";
import { PrismaClient } from "@wrabase/db";
import { signSession, SESSION_COOKIE_NAME } from "../../src/auth/session";

const OWNER_DATABASE_URL =
  process.env.TEST_OWNER_DATABASE_URL ?? "postgresql://wrabase:wrabase_dev_password@localhost:5432/wrabase";

export const ownerPrisma = new PrismaClient({ datasourceUrl: OWNER_DATABASE_URL });

export interface TenantFixture {
  tenantId: string;
  departmentId: string;
  adminUserId: string;
  managerUserId: string;
  sessionCookie: (userId: string, role: string) => string;
  cleanup: () => Promise<void>;
}

export async function createTenantFixture(namePrefix: string): Promise<TenantFixture> {
  const tenantId = randomUUID();
  const departmentId = randomUUID();
  const adminUserId = randomUUID();
  const managerUserId = randomUUID();
  const slug = `${namePrefix}-${tenantId.slice(0, 8)}`;

  await ownerPrisma.tenant.create({
    data: { id: tenantId, name: `${namePrefix} Co`, slug, status: "active" },
  });
  await ownerPrisma.department.create({
    data: { id: departmentId, tenantId, name: "Ops", prefixCode: "OPS", suffixCode: "" },
  });
  await ownerPrisma.appUser.create({
    data: {
      id: adminUserId,
      tenantId,
      authUserId: `auth|${slug}-admin`,
      email: `admin@${slug}.test`,
      name: "Test Admin",
      role: "admin",
      departmentId,
    },
  });
  await ownerPrisma.appUser.create({
    data: {
      id: managerUserId,
      tenantId,
      authUserId: `auth|${slug}-manager`,
      email: `manager@${slug}.test`,
      name: "Test Manager",
      role: "manager",
      departmentId,
    },
  });
  await ownerPrisma.department.update({ where: { id: departmentId }, data: { managerUserId } });

  const sessionCookie = (userId: string, role: string) =>
    `${SESSION_COOKIE_NAME}=${signSession({ tenantId, userId, role })}`;

  const cleanup = async () => {
    await ownerPrisma.idempotentRequest.deleteMany({ where: { tenantId } });
    await ownerPrisma.routingEvent.deleteMany({ where: { tenantId } });
    await ownerPrisma.stageInstance.deleteMany({ where: { tenantId } });
    await ownerPrisma.caseFile.deleteMany({ where: { tenantId } });
    await ownerPrisma.subStageApproval.deleteMany({ where: { tenantId } });
    await ownerPrisma.stageApprover.deleteMany({ where: { tenantId } });
    await ownerPrisma.stageDocumentRequirement.deleteMany({ where: { tenantId } });
    await ownerPrisma.stageInvoiceRequirement.deleteMany({ where: { tenantId } });
    await ownerPrisma.subStage.deleteMany({ where: { tenantId } });
    await ownerPrisma.stage.deleteMany({ where: { tenantId } });
    await ownerPrisma.workflowTemplate.deleteMany({ where: { tenantId } });
    await ownerPrisma.appUser.deleteMany({ where: { tenantId } });
    await ownerPrisma.department.deleteMany({ where: { tenantId } });
    await ownerPrisma.tenant.deleteMany({ where: { id: tenantId } });
  };

  return { tenantId, departmentId, adminUserId, managerUserId, sessionCookie, cleanup };
}

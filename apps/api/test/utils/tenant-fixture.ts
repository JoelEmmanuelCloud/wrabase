import { randomUUID } from "node:crypto";
import { PrismaClient, withTenant } from "@wrabase/db";
import { signSession, SESSION_COOKIE_NAME } from "../../src/auth/session";

const OWNER_DATABASE_URL =
  process.env.TEST_OWNER_DATABASE_URL ?? "postgresql://wrabase:wrabase_dev_password@localhost:5432/wrabase";

export const ownerPrisma = new PrismaClient({ datasourceUrl: OWNER_DATABASE_URL });

export interface TenantFixture {
  tenantId: string;
  departmentId: string;
  adminUserId: string;
  managerUserId: string;
  customerId: string;
  vendorId: string;
  locationId: string;
  sessionCookie: (userId: string, role: string) => string;
  queryAsTenant: <T>(fn: (tx: PrismaClient) => Promise<T>) => Promise<T>;
  cleanup: () => Promise<void>;
}

export async function createTenantFixture(namePrefix: string): Promise<TenantFixture> {
  const tenantId = randomUUID();
  const departmentId = randomUUID();
  const adminUserId = randomUUID();
  const managerUserId = randomUUID();
  const customerId = randomUUID();
  const vendorId = randomUUID();
  const locationId = randomUUID();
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
  await ownerPrisma.tenantCustomer.create({ data: { id: customerId, tenantId, name: "Test Customer Ltd" } });
  await ownerPrisma.tenantCustomer.create({ data: { id: vendorId, tenantId, name: "Test Vendor Ltd" } });
  await ownerPrisma.location.create({
    data: { id: locationId, tenantId, name: "Bay T1", zoneType: "main", areaSqm: 100 },
  });

  const sessionCookie = (userId: string, role: string) =>
    `${SESSION_COOKIE_NAME}=${signSession({ tenantId, userId, role })}`;

  const queryAsTenant = <T>(fn: (tx: PrismaClient) => Promise<T>) => withTenant(tenantId, fn);

  const cleanup = async () => {
    await ownerPrisma.idempotentRequest.deleteMany({ where: { tenantId } });
    await ownerPrisma.payment.deleteMany({ where: { tenantId } });
    await ownerPrisma.bill.deleteMany({ where: { tenantId } });
    await ownerPrisma.invoice.deleteMany({ where: { tenantId } });
    await ownerPrisma.saleOrder.deleteMany({ where: { tenantId } });
    await ownerPrisma.purchaseOrder.deleteMany({ where: { tenantId } });
    await ownerPrisma.dispatchAudit.deleteMany({ where: { tenantId } });
    await ownerPrisma.dispatchLine.deleteMany({ where: { tenantId } });
    await ownerPrisma.storedItem.deleteMany({ where: { tenantId } });
    await ownerPrisma.$executeRawUnsafe(
      `DELETE FROM picking_source WHERE "dispatchPickingId" IN (SELECT id FROM picking WHERE "tenantId" = $1::uuid)`,
      tenantId,
    );
    await ownerPrisma.picking.deleteMany({ where: { tenantId } });
    await ownerPrisma.location.deleteMany({ where: { tenantId } });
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
    await ownerPrisma.tenantCustomer.deleteMany({ where: { tenantId } });
    await ownerPrisma.appUser.deleteMany({ where: { tenantId } });
    await ownerPrisma.department.deleteMany({ where: { tenantId } });
    await ownerPrisma.tenant.deleteMany({ where: { id: tenantId } });
  };

  return {
    tenantId,
    departmentId,
    adminUserId,
    managerUserId,
    customerId,
    vendorId,
    locationId,
    sessionCookie,
    queryAsTenant,
    cleanup,
  };
}

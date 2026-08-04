import { Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";

@Injectable()
export class TenantLifecycleService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async suspend(tenantId: string) {
    return this.tenantPrisma.runAsPlatform(async (tx) => {
      const tenant = await tx.tenant.findUnique({ where: { id: tenantId } });
      if (!tenant) {
        throw new NotFoundException("Tenant not found");
      }
      return tx.tenant.update({ where: { id: tenantId }, data: { status: "suspended" } });
    });
  }

  async reactivate(tenantId: string) {
    return this.tenantPrisma.runAsPlatform(async (tx) => {
      const tenant = await tx.tenant.findUnique({ where: { id: tenantId } });
      if (!tenant) {
        throw new NotFoundException("Tenant not found");
      }
      return tx.tenant.update({ where: { id: tenantId }, data: { status: "active" } });
    });
  }
}

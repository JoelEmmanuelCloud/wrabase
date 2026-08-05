import { Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "../prisma/prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreateTenantDto } from "./dto/create-tenant.dto";
import { UpdateTenantDto } from "./dto/update-tenant.dto";

@Injectable()
export class TenantsService {
  constructor(private readonly prisma: PrismaService) {}

  list() {
    return this.prisma.client.tenant.findMany({ orderBy: { createdAt: "desc" } });
  }

  async provision(dto: CreateTenantDto) {
    return this.prisma.client.tenant.create({
      data: {
        name: dto.name,
        slug: dto.slug,
        baseCurrency: dto.baseCurrency ?? "NGN",
        sessionTimeoutMinutes: dto.sessionTimeoutMinutes ?? 30,
        authOrgId: dto.authOrgId,
      },
    });
  }

  async getCurrent() {
    const { tenantId } = getRequestContext();
    const tenant = await this.prisma.client.tenant.findUnique({ where: { id: tenantId } });
    if (!tenant) {
      throw new NotFoundException("Tenant not found");
    }
    return tenant;
  }

  async updateCurrent(dto: UpdateTenantDto) {
    const { tenantId } = getRequestContext();
    return this.prisma.client.tenant.update({
      where: { id: tenantId },
      data: dto,
    });
  }
}

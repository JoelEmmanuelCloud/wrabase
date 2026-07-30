import { Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { CreateSupportGrantDto } from "./dto/create-support-grant.dto";

@Injectable()
export class SupportGrantsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    return this.tenantPrisma.runAsPlatform((tx) =>
      tx.supportGrant.findMany({ orderBy: { createdAt: "desc" } }),
    );
  }

  create(dto: CreateSupportGrantDto) {
    return this.tenantPrisma.runAsPlatform((tx) =>
      tx.supportGrant.create({
        data: {
          tenantId: dto.tenantId,
          platformUser: dto.platformUser,
          reason: dto.reason,
          expiresAt: new Date(dto.expiresAt),
        },
      }),
    );
  }

  async revoke(id: string) {
    const existing = await this.tenantPrisma.runAsPlatform((tx) =>
      tx.supportGrant.findUnique({ where: { id } }),
    );
    if (!existing) {
      throw new NotFoundException("Support grant not found");
    }
    return this.tenantPrisma.runAsPlatform((tx) =>
      tx.supportGrant.update({ where: { id }, data: { revokedAt: new Date() } }),
    );
  }
}

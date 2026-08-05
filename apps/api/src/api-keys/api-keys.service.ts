import { ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { generateApiKey } from "../auth/api-key";
import { CreateApiKeyDto } from "./dto/create-api-key.dto";

@Injectable()
export class ApiKeysService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    const { userId, role } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.apiKey.findMany({
        where: role === "admin" ? undefined : { userId },
        select: {
          id: true,
          userId: true,
          scopes: true,
          lastUsedAt: true,
          revokedAt: true,
          createdAt: true,
        },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  async create(dto: CreateApiKeyDto) {
    const { tenantId, userId } = getRequestContext();
    const { plaintext, hash } = generateApiKey(tenantId);

    const record = await this.tenantPrisma.run((tx) =>
      tx.apiKey.create({
        data: {
          tenantId,
          userId,
          keyHash: hash,
          scopes: dto.scopes ?? [],
        },
      }),
    );

    return { id: record.id, key: plaintext, createdAt: record.createdAt };
  }

  async revoke(id: string) {
    const { userId, role } = getRequestContext();
    const existing = await this.tenantPrisma.run((tx) => tx.apiKey.findUnique({ where: { id } }));
    if (!existing) {
      throw new NotFoundException("API key not found");
    }
    if (existing.userId !== userId && role !== "admin") {
      throw new ForbiddenException("You can only revoke your own API keys");
    }
    return this.tenantPrisma.run((tx) =>
      tx.apiKey.update({ where: { id }, data: { revokedAt: new Date() } }),
    );
  }
}

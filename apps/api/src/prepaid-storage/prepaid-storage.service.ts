import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { CreatePrepaidStorageDto } from "./dto/prepaid-storage.dto";

@Injectable()
export class PrepaidStorageService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list() {
    return this.tenantPrisma.run((tx) =>
      tx.prepaidStorage.findMany({
        include: { items: { include: { storedItem: true } } },
        orderBy: { createdAt: "desc" },
      }),
    );
  }

  create(dto: CreatePrepaidStorageDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run((tx) =>
      tx.prepaidStorage.create({
        data: {
          tenantId,
          tenantCustomerId: dto.tenantCustomerId,
          containerRef: dto.containerRef,
          flatRate: dto.flatRate,
          period: dto.period,
          photos: dto.photos ?? [],
          items: {
            create: (dto.storedItemIds ?? []).map((storedItemId) => ({ storedItemId })),
          },
        },
        include: { items: { include: { storedItem: true } } },
      }),
    );
  }
}

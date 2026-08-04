import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { getRequestContext } from "../common/request-context";
import { PutStorageBandsDto } from "./dto/storage-bands.dto";

@Injectable()
export class StorageBandsService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  list(tenantCustomerId: string | undefined) {
    return this.tenantPrisma.run((tx) =>
      tx.storageBandConfig.findMany({
        where: { tenantCustomerId },
        include: { lines: { orderBy: { bandFrom: "asc" } } },
      }),
    );
  }

  async put(dto: PutStorageBandsDto) {
    const { tenantId } = getRequestContext();
    return this.tenantPrisma.run(async (tx) => {
      let config = await tx.storageBandConfig.findFirst({ where: { tenantCustomerId: dto.tenantCustomerId } });
      if (!config) {
        config = await tx.storageBandConfig.create({
          data: { tenantId, tenantCustomerId: dto.tenantCustomerId },
        });
      }
      await tx.storageBandLine.deleteMany({ where: { storageBandConfigId: config.id } });
      for (const line of dto.lines) {
        await tx.storageBandLine.create({
          data: {
            tenantId,
            storageBandConfigId: config.id,
            bandFrom: line.bandFrom,
            bandTo: line.bandTo,
            rate: line.rate,
          },
        });
      }
      return tx.storageBandConfig.findUnique({
        where: { id: config.id },
        include: { lines: { orderBy: { bandFrom: "asc" } } },
      });
    });
  }
}

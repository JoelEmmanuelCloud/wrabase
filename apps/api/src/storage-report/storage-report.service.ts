import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { StorageReportQueryDto } from "./dto/storage-report-query.dto";
import { computeStoredItemUsage } from "./storage-computation";

@Injectable()
export class StorageReportService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async generate(query: StorageReportQueryDto) {
    const from = new Date(query.from);
    const to = new Date(query.to);

    return this.tenantPrisma.run(async (tx) => {
      const usage = await computeStoredItemUsage(tx, query.customer, from, to);

      const bandConfig = await tx.storageBandConfig.findFirst({
        where: { tenantCustomerId: query.customer },
        include: { lines: { orderBy: { bandFrom: "asc" } } },
      });
      const prepaidRecords = await tx.prepaidStorage.findMany({
        where: { tenantCustomerId: query.customer },
        include: { items: true },
      });

      const taggedLines = [];
      let taggedTotal = 0;

      for (const item of usage) {
        if (item.isPrepaid) {
          continue;
        }
        const band = bandConfig?.lines.find(
          (line) => item.areaSqm >= Number(line.bandFrom) && (line.bandTo === null || item.areaSqm < Number(line.bandTo)),
        );
        const rate = band ? Number(band.rate) : 0;
        const amount = item.areaSqm * item.storageDays * rate;
        taggedTotal += amount;
        taggedLines.push({
          storedItemId: item.storedItemId,
          productId: item.productId,
          locationId: item.locationId,
          customerPoRef: item.customerPoRef,
          areaSqm: item.areaSqm,
          storageDays: item.storageDays,
          rate,
          amount,
        });
      }

      const prepaidLines = prepaidRecords.map((record) => ({
        prepaidStorageId: record.id,
        containerRef: record.containerRef,
        period: record.period,
        flatRate: Number(record.flatRate),
      }));
      const prepaidTotal = prepaidLines.reduce((sum, line) => sum + line.flatRate, 0);

      return {
        customer: query.customer,
        from: query.from,
        to: query.to,
        prepaidLines,
        taggedLines,
        totals: { prepaidTotal, taggedTotal, grandTotal: prepaidTotal + taggedTotal },
      };
    });
  }
}

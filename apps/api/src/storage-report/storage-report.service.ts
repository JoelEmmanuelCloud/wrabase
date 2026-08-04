import { Injectable } from "@nestjs/common";
import { TenantPrismaService } from "../prisma/tenant-prisma.service";
import { StorageReportQueryDto } from "./dto/storage-report-query.dto";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

@Injectable()
export class StorageReportService {
  constructor(private readonly tenantPrisma: TenantPrismaService) {}

  async generate(query: StorageReportQueryDto) {
    const from = new Date(query.from);
    const to = new Date(query.to);

    return this.tenantPrisma.run(async (tx) => {
      const prepaidRecords = await tx.prepaidStorage.findMany({
        where: { tenantCustomerId: query.customer },
        include: { items: true },
      });
      const prepaidStoredItemIds = new Set(
        prepaidRecords.flatMap((record) => record.items.map((item) => item.storedItemId)),
      );

      const bandConfig = await tx.storageBandConfig.findFirst({
        where: { tenantCustomerId: query.customer },
        include: { lines: { orderBy: { bandFrom: "asc" } } },
      });

      const candidateItems = await tx.storedItem.findMany({
        where: {
          tenantCustomerId: query.customer,
          receivedAt: { lte: to },
          OR: [{ dispatchedAt: null }, { dispatchedAt: { gte: from } }],
        },
        include: { location: true },
      });

      const taggedLines = [];
      let taggedTotal = 0;

      for (const item of candidateItems) {
        if (prepaidStoredItemIds.has(item.id)) {
          continue;
        }
        const effectiveStart = item.receivedAt > from ? item.receivedAt : from;
        const effectiveEnd = item.dispatchedAt && item.dispatchedAt < to ? item.dispatchedAt : to;
        if (effectiveEnd <= effectiveStart) {
          continue;
        }
        const storageDays = Math.max(1, Math.ceil((effectiveEnd.getTime() - effectiveStart.getTime()) / MS_PER_DAY));
        const areaSqm = Number(item.areaSqm ?? 0);
        const band = bandConfig?.lines.find(
          (line) => areaSqm >= Number(line.bandFrom) && (line.bandTo === null || areaSqm < Number(line.bandTo)),
        );
        const rate = band ? Number(band.rate) : 0;
        const amount = areaSqm * storageDays * rate;
        taggedTotal += amount;
        taggedLines.push({
          storedItemId: item.id,
          productId: item.productId,
          locationId: item.locationId,
          customerPoRef: item.customerPoRef,
          areaSqm,
          storageDays,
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

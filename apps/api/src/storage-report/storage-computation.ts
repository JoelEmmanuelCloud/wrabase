import { PrismaClient } from "@wrabase/db";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

export interface StoredItemUsage {
  storedItemId: string;
  productId: string;
  locationId: string;
  customerPoRef: string | null;
  areaSqm: number;
  storageDays: number;
  isPrepaid: boolean;
}

export async function computeStoredItemUsage(
  tx: PrismaClient,
  tenantCustomerId: string,
  from: Date,
  to: Date,
): Promise<StoredItemUsage[]> {
  const prepaidRecords = await tx.prepaidStorage.findMany({
    where: { tenantCustomerId },
    include: { items: true },
  });
  const prepaidStoredItemIds = new Set(
    prepaidRecords.flatMap((record) => record.items.map((item) => item.storedItemId)),
  );

  const candidateItems = await tx.storedItem.findMany({
    where: {
      tenantCustomerId,
      receivedAt: { lte: to },
      OR: [{ dispatchedAt: null }, { dispatchedAt: { gte: from } }],
    },
  });

  const usage: StoredItemUsage[] = [];
  for (const item of candidateItems) {
    const effectiveStart = item.receivedAt > from ? item.receivedAt : from;
    const effectiveEnd = item.dispatchedAt && item.dispatchedAt < to ? item.dispatchedAt : to;
    if (effectiveEnd <= effectiveStart) {
      continue;
    }
    const storageDays = Math.max(1, Math.ceil((effectiveEnd.getTime() - effectiveStart.getTime()) / MS_PER_DAY));
    usage.push({
      storedItemId: item.id,
      productId: item.productId,
      locationId: item.locationId,
      customerPoRef: item.customerPoRef,
      areaSqm: Number(item.areaSqm ?? 0),
      storageDays,
      isPrepaid: prepaidStoredItemIds.has(item.id),
    });
  }
  return usage;
}

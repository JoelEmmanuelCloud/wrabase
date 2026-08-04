import { PrismaClient } from "@wrabase/db";

export async function postFleetCost(
  tx: PrismaClient,
  tenantId: string,
  asset: { id: string; assetCode: string; analyticAccountId: string | null },
  amount: number | undefined,
  currency: string | undefined,
  date: Date,
  reference: string,
): Promise<string | null> {
  if (!amount || amount <= 0) {
    return null;
  }
  try {
    const config = await tx.fleetAccountingConfig.findFirst({ where: { tenantId, active: true } });
    if (!config) {
      return null;
    }
    const [expenseAccount, clearingAccount, journal] = await Promise.all([
      tx.account.findUnique({ where: { id: config.expenseAccountId } }),
      tx.account.findUnique({ where: { id: config.clearingAccountId } }),
      tx.journal.findUnique({ where: { id: config.journalId } }),
    ]);
    if (!expenseAccount || !clearingAccount || !journal) {
      return null;
    }
    const analyticAccountId = asset.analyticAccountId ?? `FLEET-${asset.assetCode}`;
    const entry = await tx.journalEntry.create({
      data: { tenantId, journalId: journal.id, date, reference },
    });
    await tx.journalLine.create({
      data: {
        tenantId,
        journalEntryId: entry.id,
        accountId: expenseAccount.id,
        debit: amount,
        credit: 0,
        currency: currency ?? "NGN",
        analyticAccountId,
      },
    });
    await tx.journalLine.create({
      data: {
        tenantId,
        journalEntryId: entry.id,
        accountId: clearingAccount.id,
        debit: 0,
        credit: amount,
        currency: currency ?? "NGN",
        analyticAccountId,
      },
    });
    return entry.id;
  } catch {
    return null;
  }
}

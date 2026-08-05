import { Queue, Worker, type ConnectionOptions } from "bullmq";
import { Prisma, prisma, withTenant } from "@wrabase/db";
import { RECURRENCE_COMPLIANCE_QUEUE, RecurrenceComplianceJobResult } from "@wrabase/jobs";

const MS_PER_DAY = 24 * 60 * 60 * 1000;

interface RecurrenceState {
  intervalDays: number;
  periodType: string;
  maxSubmissionWindowDays: number;
  failedCount?: number;
  successCount?: number;
  successRatingPct?: number;
  lastCheckedAt?: string | null;
}

export function createRecurrenceComplianceQueue(connection: ConnectionOptions): Queue {
  return new Queue(RECURRENCE_COMPLIANCE_QUEUE, { connection });
}

export async function scheduleRecurrenceComplianceCheck(queue: Queue): Promise<void> {
  await queue.upsertJobScheduler("recurrence-compliance-daily", { every: 24 * 60 * 60 * 1000 }, { name: "check", data: {} });
}

export function createRecurrenceComplianceWorker(connection: ConnectionOptions): Worker {
  return new Worker<Record<string, never>, RecurrenceComplianceJobResult>(
    RECURRENCE_COMPLIANCE_QUEUE,
    async () => {
      const tenants = await prisma.tenant.findMany({ where: { status: "active" } });
      const missed: RecurrenceComplianceJobResult["missed"] = [];

      for (const tenant of tenants) {
        await withTenant(tenant.id, async (tx) => {
          const folders = await tx.documentFolder.findMany({
            where: { recurrence: { not: Prisma.JsonNull } },
            include: { caseFile: true },
          });

          for (const folder of folders) {
            const recurrence = folder.recurrence as unknown as RecurrenceState | null;
            if (!recurrence || !recurrence.maxSubmissionWindowDays) {
              continue;
            }
            const since = recurrence.lastCheckedAt ? new Date(recurrence.lastCheckedAt) : folder.createdAt;
            const windowEnd = new Date(since.getTime() + recurrence.maxSubmissionWindowDays * MS_PER_DAY);
            const now = new Date();
            if (now < windowEnd) {
              continue;
            }

            const newDocument = await tx.document.findFirst({
              where: { folderId: folder.id, uploadedAt: { gt: since } },
            });
            const isMissed = !newDocument;
            const failedCount = (recurrence.failedCount ?? 0) + (isMissed ? 1 : 0);
            const successCount = (recurrence.successCount ?? 0) + (isMissed ? 0 : 1);
            const total = failedCount + successCount;
            const successRatingPct = total > 0 ? (successCount / total) * 100 : 100;

            await tx.documentFolder.update({
              where: { id: folder.id },
              data: {
                recurrence: {
                  ...recurrence,
                  failedCount,
                  successCount,
                  successRatingPct,
                  lastCheckedAt: now.toISOString(),
                },
              },
            });

            if (isMissed) {
              const requesterUserId = folder.caseFile?.requesterUserId ?? null;
              if (requesterUserId) {
                await tx.notificationLog.create({
                  data: {
                    tenantId: tenant.id,
                    channel: "in_app",
                    recipient: requesterUserId,
                    template: "recurrence_missed_submission",
                    status: "sent",
                    sentAt: now,
                  },
                });
              }
              missed.push({
                tenantId: tenant.id,
                folderId: folder.id,
                caseFileId: folder.caseFileId,
                requesterUserId,
              });
            }
          }
        });
      }

      return { missed };
    },
    { connection },
  );
}

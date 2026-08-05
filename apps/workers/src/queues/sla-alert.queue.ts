import { Queue, Worker, type ConnectionOptions } from "bullmq";
import { prisma, withTenant } from "@wrabase/db";
import { SLA_ALERT_QUEUE, SlaAlertJobResult } from "@wrabase/jobs";
import { computeSlaStatus } from "../sla/compute-sla-status";

export function createSlaAlertQueue(connection: ConnectionOptions): Queue {
  return new Queue(SLA_ALERT_QUEUE, { connection });
}

export async function scheduleSlaAlertScan(queue: Queue): Promise<void> {
  await queue.upsertJobScheduler("sla-alert-every-2-hours", { every: 2 * 60 * 60 * 1000 }, { name: "scan", data: {} });
}

export function createSlaAlertWorker(connection: ConnectionOptions): Worker {
  return new Worker<Record<string, never>, SlaAlertJobResult>(
    SLA_ALERT_QUEUE,
    async () => {
      const tenants = await prisma.tenant.findMany({ where: { status: "active" } });
      const alerts: SlaAlertJobResult["alerts"] = [];

      for (const tenant of tenants) {
        await withTenant(tenant.id, async (tx) => {
          const cases = await tx.caseFile.findMany({
            where: { state: "in_progress" },
            include: { currentStage: true, stageInstances: { where: { exitedAt: null }, orderBy: { enteredAt: "desc" } } },
          });
          for (const caseFile of cases) {
            const status = computeSlaStatus(caseFile.currentStage, caseFile.stageInstances[0] ?? null);
            if (status !== "red" || !caseFile.requesterUserId) {
              continue;
            }
            await tx.notificationLog.create({
              data: {
                tenantId: tenant.id,
                channel: "in_app",
                recipient: caseFile.requesterUserId,
                template: "sla_red_alert",
                status: "sent",
                sentAt: new Date(),
              },
            });
            alerts.push({
              tenantId: tenant.id,
              caseFileId: caseFile.id,
              code: caseFile.code,
              requesterUserId: caseFile.requesterUserId,
            });
          }
        });
      }

      return { alerts };
    },
    { connection },
  );
}

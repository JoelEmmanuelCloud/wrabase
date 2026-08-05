import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { QueueEvents } from "bullmq";
import { RECURRENCE_COMPLIANCE_QUEUE, RecurrenceComplianceJobResult } from "@wrabase/jobs";
import { getRedisConnection } from "../common/redis";
import { RealtimeGateway } from "../realtime/realtime.gateway";

@Injectable()
export class RecurrenceComplianceEventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(RecurrenceComplianceEventsService.name);
  private queueEvents?: QueueEvents;

  constructor(private readonly realtimeGateway: RealtimeGateway) {}

  onModuleInit(): void {
    this.queueEvents = new QueueEvents(RECURRENCE_COMPLIANCE_QUEUE, { connection: getRedisConnection() });
    this.queueEvents.on("completed", ({ returnvalue }) => {
      const result = returnvalue as unknown as RecurrenceComplianceJobResult;
      for (const item of result.missed ?? []) {
        this.realtimeGateway.emitToTenant(item.tenantId, "notification.created", {
          template: "recurrence_missed_submission",
          folderId: item.folderId,
          caseFileId: item.caseFileId,
        });
      }
    });
    this.queueEvents.on("failed", ({ jobId, failedReason }) => {
      this.logger.error(`Recurrence compliance job ${jobId} failed: ${failedReason}`);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.queueEvents?.close();
  }
}

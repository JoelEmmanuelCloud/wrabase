import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { QueueEvents } from "bullmq";
import { SLA_ALERT_QUEUE, SlaAlertJobResult } from "@wrabase/jobs";
import { getRedisConnection } from "../common/redis";
import { RealtimeGateway } from "../realtime/realtime.gateway";

@Injectable()
export class SlaAlertEventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(SlaAlertEventsService.name);
  private queueEvents?: QueueEvents;

  constructor(private readonly realtimeGateway: RealtimeGateway) {}

  onModuleInit(): void {
    this.queueEvents = new QueueEvents(SLA_ALERT_QUEUE, { connection: getRedisConnection() });
    this.queueEvents.on("completed", ({ returnvalue }) => {
      const result = returnvalue as unknown as SlaAlertJobResult;
      for (const alert of result.alerts ?? []) {
        this.realtimeGateway.emitToTenant(alert.tenantId, "case.sla_alert", alert);
      }
    });
    this.queueEvents.on("failed", ({ jobId, failedReason }) => {
      this.logger.error(`SLA alert scan job ${jobId} failed: ${failedReason}`);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.queueEvents?.close();
  }
}

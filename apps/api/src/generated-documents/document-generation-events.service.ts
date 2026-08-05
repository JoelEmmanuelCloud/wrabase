import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from "@nestjs/common";
import { QueueEvents } from "bullmq";
import { DOCUMENT_GENERATION_QUEUE, DocumentGenerationJobResult } from "@wrabase/jobs";
import { getRedisConnection } from "../common/redis";
import { RealtimeGateway } from "../realtime/realtime.gateway";

@Injectable()
export class DocumentGenerationEventsService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(DocumentGenerationEventsService.name);
  private queueEvents?: QueueEvents;

  constructor(private readonly realtimeGateway: RealtimeGateway) {}

  onModuleInit(): void {
    this.queueEvents = new QueueEvents(DOCUMENT_GENERATION_QUEUE, { connection: getRedisConnection() });
    this.queueEvents.on("completed", ({ returnvalue }) => {
      const result = returnvalue as unknown as DocumentGenerationJobResult;
      this.realtimeGateway.emitToTenant(result.tenantId, "document.generated", result);
    });
    this.queueEvents.on("failed", ({ jobId, failedReason }) => {
      this.logger.error(`Document generation job ${jobId} failed: ${failedReason}`);
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.queueEvents?.close();
  }
}

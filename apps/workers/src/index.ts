import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "..", ".env"), override: true });

import { createRedisConnection } from "./redis";
import { createHeartbeatQueue, createHeartbeatWorker, scheduleHeartbeat } from "./queues/heartbeat.queue";
import { createDocumentGenerationWorker } from "./queues/document-generation.queue";
import { createSlaAlertQueue, createSlaAlertWorker, scheduleSlaAlertScan } from "./queues/sla-alert.queue";
import {
  createRecurrenceComplianceQueue,
  createRecurrenceComplianceWorker,
  scheduleRecurrenceComplianceCheck,
} from "./queues/recurrence-compliance.queue";

async function main() {
  const connection = createRedisConnection();

  const heartbeatQueue = createHeartbeatQueue(connection);
  await scheduleHeartbeat(heartbeatQueue);

  const heartbeatWorker = createHeartbeatWorker(connection);
  heartbeatWorker.on("completed", (job, result) => {
    console.log(`[heartbeat] job ${job.id} completed`, result);
  });
  heartbeatWorker.on("failed", (job, error) => {
    console.error(`[heartbeat] job ${job?.id} failed`, error);
  });

  const documentGenerationWorker = createDocumentGenerationWorker(connection);
  documentGenerationWorker.on("completed", (job, result) => {
    console.log(`[document-generation] job ${job.id} completed`, result);
  });
  documentGenerationWorker.on("failed", (job, error) => {
    console.error(`[document-generation] job ${job?.id} failed`, error);
  });

  const slaAlertQueue = createSlaAlertQueue(connection);
  await scheduleSlaAlertScan(slaAlertQueue);
  const slaAlertWorker = createSlaAlertWorker(connection);
  slaAlertWorker.on("completed", (job, result) => {
    console.log(`[sla-alert] job ${job.id} completed with ${result.alerts.length} alert(s)`);
  });
  slaAlertWorker.on("failed", (job, error) => {
    console.error(`[sla-alert] job ${job?.id} failed`, error);
  });

  const recurrenceComplianceQueue = createRecurrenceComplianceQueue(connection);
  await scheduleRecurrenceComplianceCheck(recurrenceComplianceQueue);
  const recurrenceComplianceWorker = createRecurrenceComplianceWorker(connection);
  recurrenceComplianceWorker.on("completed", (job, result) => {
    console.log(`[recurrence-compliance] job ${job.id} completed with ${result.missed.length} missed submission(s)`);
  });
  recurrenceComplianceWorker.on("failed", (job, error) => {
    console.error(`[recurrence-compliance] job ${job?.id} failed`, error);
  });

  console.log("Wrabase workers started");

  const shutdown = async () => {
    console.log("Shutting down workers...");
    await heartbeatWorker.close();
    await heartbeatQueue.close();
    await documentGenerationWorker.close();
    await slaAlertWorker.close();
    await slaAlertQueue.close();
    await recurrenceComplianceWorker.close();
    await recurrenceComplianceQueue.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error("Fatal error starting workers", error);
  process.exit(1);
});

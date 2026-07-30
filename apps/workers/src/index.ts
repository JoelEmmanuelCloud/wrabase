import path from "node:path";
import dotenv from "dotenv";

dotenv.config({ path: path.resolve(__dirname, "..", ".env"), override: true });

import { createRedisConnection } from "./redis";
import { createHeartbeatQueue, createHeartbeatWorker, scheduleHeartbeat } from "./queues/heartbeat.queue";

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

  console.log("Wrabase workers started");

  const shutdown = async () => {
    console.log("Shutting down workers...");
    await heartbeatWorker.close();
    await heartbeatQueue.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);
}

main().catch((error) => {
  console.error("Fatal error starting workers", error);
  process.exit(1);
});

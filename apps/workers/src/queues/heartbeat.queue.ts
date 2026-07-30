import { Queue, Worker, type ConnectionOptions } from "bullmq";
import { prisma } from "@wrabase/db";

export const HEARTBEAT_QUEUE_NAME = "heartbeat";

export function createHeartbeatQueue(connection: ConnectionOptions): Queue {
  return new Queue(HEARTBEAT_QUEUE_NAME, { connection });
}

export async function scheduleHeartbeat(queue: Queue): Promise<void> {
  await queue.upsertJobScheduler(
    "heartbeat-every-minute",
    { every: 60_000 },
    { name: "heartbeat", data: {} },
  );
}

export function createHeartbeatWorker(connection: ConnectionOptions): Worker {
  return new Worker(
    HEARTBEAT_QUEUE_NAME,
    async () => {
      const startedAt = Date.now();
      await prisma.$queryRaw`SELECT 1`;
      return { checkedDbAt: new Date().toISOString(), tookMs: Date.now() - startedAt };
    },
    { connection },
  );
}

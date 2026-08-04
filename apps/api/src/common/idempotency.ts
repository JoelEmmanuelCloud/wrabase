import { BadRequestException } from "@nestjs/common";
import { Prisma, PrismaClient } from "@wrabase/db";

export async function withIdempotency<T>(
  tx: PrismaClient,
  tenantId: string,
  endpoint: string,
  key: string | undefined,
  fn: () => Promise<T>,
): Promise<T> {
  if (!key) {
    throw new BadRequestException("Idempotency-Key header is required for this operation");
  }
  const existing = await tx.idempotentRequest.findUnique({
    where: { tenantId_endpoint_key: { tenantId, endpoint, key } },
  });
  if (existing) {
    return existing.responseBody as T;
  }
  const result = await fn();
  await tx.idempotentRequest.create({
    data: { tenantId, endpoint, key, statusCode: 201, responseBody: result as unknown as Prisma.InputJsonValue },
  });
  return result;
}

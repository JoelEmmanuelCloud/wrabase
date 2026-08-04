-- CreateTable
CREATE TABLE "idempotent_request" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "endpoint" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "statusCode" INTEGER NOT NULL,
    "responseBody" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "idempotent_request_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "idempotent_request_tenantId_idx" ON "idempotent_request"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "idempotent_request_tenantId_endpoint_key_key" ON "idempotent_request"("tenantId", "endpoint", "key");

-- AddForeignKey
ALTER TABLE "idempotent_request" ADD CONSTRAINT "idempotent_request_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS for the new tenant-scoped table (mirrors 20260730111644_rls_and_roles)
GRANT SELECT, INSERT, UPDATE, DELETE ON "idempotent_request" TO wrabase_app;

ALTER TABLE "idempotent_request" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "idempotent_request" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "idempotent_request"
  USING ("tenantId" = current_setting('app.current_tenant_id')::uuid);

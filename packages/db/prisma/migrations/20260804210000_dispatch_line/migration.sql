-- CreateTable
CREATE TABLE "dispatch_line" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "dispatchPickingId" UUID NOT NULL,
    "receiptPickingId" UUID NOT NULL,
    "productId" TEXT NOT NULL,
    "qtyRequested" DECIMAL(18,4) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dispatch_line_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "dispatch_line_tenantId_idx" ON "dispatch_line"("tenantId");

-- AddForeignKey
ALTER TABLE "dispatch_line" ADD CONSTRAINT "dispatch_line_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_line" ADD CONSTRAINT "dispatch_line_dispatchPickingId_fkey" FOREIGN KEY ("dispatchPickingId") REFERENCES "picking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_line" ADD CONSTRAINT "dispatch_line_receiptPickingId_fkey" FOREIGN KEY ("receiptPickingId") REFERENCES "picking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- RLS for the new tenant-scoped table (mirrors 20260730111644_rls_and_roles)
GRANT SELECT, INSERT, UPDATE, DELETE ON "dispatch_line" TO wrabase_app;

ALTER TABLE "dispatch_line" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "dispatch_line" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "dispatch_line"
  USING ("tenantId" = current_setting('app.current_tenant_id')::uuid);

-- AlterTable
ALTER TABLE "case_attachment" ADD COLUMN     "requirementId" UUID;

-- AlterTable
ALTER TABLE "invoice" ADD COLUMN     "requirementId" UUID;

-- CreateTable
CREATE TABLE "sub_stage_approval" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "subStageId" UUID NOT NULL,
    "approvedBy" UUID NOT NULL,
    "approvedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "comment" TEXT,

    CONSTRAINT "sub_stage_approval_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "sub_stage_approval_tenantId_idx" ON "sub_stage_approval"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "sub_stage_approval_caseFileId_subStageId_key" ON "sub_stage_approval"("caseFileId", "subStageId");

-- CreateIndex
CREATE INDEX "case_attachment_requirementId_idx" ON "case_attachment"("requirementId");

-- CreateIndex
CREATE INDEX "invoice_requirementId_idx" ON "invoice"("requirementId");

-- AddForeignKey
ALTER TABLE "sub_stage_approval" ADD CONSTRAINT "sub_stage_approval_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_stage_approval" ADD CONSTRAINT "sub_stage_approval_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_stage_approval" ADD CONSTRAINT "sub_stage_approval_subStageId_fkey" FOREIGN KEY ("subStageId") REFERENCES "sub_stage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_stage_approval" ADD CONSTRAINT "sub_stage_approval_approvedBy_fkey" FOREIGN KEY ("approvedBy") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_attachment" ADD CONSTRAINT "case_attachment_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "stage_document_requirement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_requirementId_fkey" FOREIGN KEY ("requirementId") REFERENCES "stage_invoice_requirement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RLS for the new tenant-scoped table (mirrors 20260730111644_rls_and_roles)
GRANT SELECT, INSERT, UPDATE, DELETE ON "sub_stage_approval" TO wrabase_app;

ALTER TABLE "sub_stage_approval" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sub_stage_approval" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "sub_stage_approval"
  USING ("tenantId" = current_setting('app.current_tenant_id')::uuid);

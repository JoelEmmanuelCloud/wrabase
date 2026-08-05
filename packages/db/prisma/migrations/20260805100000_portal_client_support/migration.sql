-- DropForeignKey
ALTER TABLE "case_file" DROP CONSTRAINT "case_file_requesterUserId_fkey";

-- AlterTable
ALTER TABLE "case_file" ADD COLUMN     "originatedByPortal" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "portalRequesterId" UUID,
ALTER COLUMN "requesterUserId" DROP NOT NULL;

-- CreateTable
CREATE TABLE "portal_invite" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "tenantCustomerId" UUID NOT NULL,
    "email" TEXT NOT NULL,
    "invitedByUserId" UUID NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "acceptedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "portal_invite_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "portal_invite_tenantId_idx" ON "portal_invite"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "portal_invite_tenantId_tenantCustomerId_email_key" ON "portal_invite"("tenantId", "tenantCustomerId", "email");

-- AddForeignKey
ALTER TABLE "portal_invite" ADD CONSTRAINT "portal_invite_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_invite" ADD CONSTRAINT "portal_invite_tenantCustomerId_fkey" FOREIGN KEY ("tenantCustomerId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "portal_invite" ADD CONSTRAINT "portal_invite_invitedByUserId_fkey" FOREIGN KEY ("invitedByUserId") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_requesterUserId_fkey" FOREIGN KEY ("requesterUserId") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_portalRequesterId_fkey" FOREIGN KEY ("portalRequesterId") REFERENCES "tenant_customer_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- RLS for the new tenant-scoped table (mirrors 20260730111644_rls_and_roles)
GRANT SELECT, INSERT, UPDATE, DELETE ON "portal_invite" TO wrabase_app;

ALTER TABLE "portal_invite" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "portal_invite" FORCE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation ON "portal_invite"
  USING ("tenantId" = current_setting('app.current_tenant_id')::uuid);

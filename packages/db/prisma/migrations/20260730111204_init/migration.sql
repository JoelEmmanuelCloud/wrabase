-- CreateEnum
CREATE TYPE "TenantStatus" AS ENUM ('active', 'suspended', 'offboarding');

-- CreateEnum
CREATE TYPE "AppUserRole" AS ENUM ('admin', 'manager', 'ops', 'driver');

-- CreateEnum
CREATE TYPE "BusinessLine" AS ENUM ('transport', 'warehouse', 'procurement', 'agency', 'cfwd', 'travel', 'internal_request');

-- CreateEnum
CREATE TYPE "MemoType" AS ENUM ('leave', 'cash_advance', 'soe', 'staff_loan', 'payment', 'internal_memo', 'employee_update', 'material_request', 'procurement_request', 'vehicle_request', 'server_access', 'recruitment_request');

-- CreateEnum
CREATE TYPE "StageType" AS ENUM ('normal', 'invoice_check', 'validate_invoice', 'file_check', 'file_closure', 'closed');

-- CreateEnum
CREATE TYPE "ApproverResolutionType" AS ENUM ('department_manager', 'administrative_supervisor', 'named_user');

-- CreateEnum
CREATE TYPE "CaseFileState" AS ENUM ('draft', 'in_progress', 'closed');

-- CreateEnum
CREATE TYPE "StageInstanceOutcome" AS ENUM ('approved', 'returned', 'forwarded', 'skipped');

-- CreateEnum
CREATE TYPE "RoutingEventType" AS ENUM ('forward', 'return', 'follower_added', 'branch_chosen');

-- CreateEnum
CREATE TYPE "PickingDirection" AS ENUM ('in', 'out');

-- CreateEnum
CREATE TYPE "PickingState" AS ENUM ('draft', 'arrived', 'allocated', 'done', 'awaiting_dispatch', 'dispatch', 'cancelled');

-- CreateEnum
CREATE TYPE "DispatchType" AS ENUM ('full', 'partial', 'fractional');

-- CreateEnum
CREATE TYPE "ZoneType" AS ENUM ('main', 'bonded', 'covered_stacking', 'open_stacking');

-- CreateEnum
CREATE TYPE "PutawayState" AS ENUM ('pending_print', 'pending_scan', 'location_mismatch', 'completed');

-- CreateEnum
CREATE TYPE "ShipmentGroupType" AS ENUM ('vessel', 'project');

-- CreateEnum
CREATE TYPE "NegativeStockLevel" AS ENUM ('product', 'category', 'location');

-- CreateEnum
CREATE TYPE "ModeOfTransport" AS ENUM ('sea', 'air', 'road', 'rail');

-- CreateEnum
CREATE TYPE "ClearanceStage" AS ENUM ('afs_received', 'pre_release', 'idec_issued', 'examination', 'delivered');

-- CreateEnum
CREATE TYPE "FrameAgreementStatus" AS ENUM ('draft', 'active', 'closed');

-- CreateEnum
CREATE TYPE "AccountType" AS ENUM ('asset', 'liability', 'equity', 'income', 'expense');

-- CreateEnum
CREATE TYPE "PurchaseOrderState" AS ENUM ('draft', 'confirmed', 'cancelled');

-- CreateEnum
CREATE TYPE "SaleOrderState" AS ENUM ('draft', 'confirmed', 'cancelled');

-- CreateEnum
CREATE TYPE "InvoiceState" AS ENUM ('draft', 'posted', 'paid', 'cancelled');

-- CreateEnum
CREATE TYPE "BillState" AS ENUM ('draft', 'posted', 'paid', 'cancelled');

-- CreateEnum
CREATE TYPE "PaymentDirection" AS ENUM ('inbound', 'outbound');

-- CreateEnum
CREATE TYPE "PaymentScheduleStatus" AS ENUM ('draft', 'exported', 'completed');

-- CreateEnum
CREATE TYPE "FxFallbackBehavior" AS ENUM ('block', 'last_known_with_alert');

-- CreateEnum
CREATE TYPE "FleetAssetType" AS ENUM ('truck', 'trailer', 'pickup', 'generator', 'forklift', 'other');

-- CreateEnum
CREATE TYPE "FuelType" AS ENUM ('petrol', 'diesel', 'electric', 'hybrid', 'none');

-- CreateEnum
CREATE TYPE "OwnershipStatus" AS ENUM ('owned', 'rented', 'sold');

-- CreateEnum
CREATE TYPE "FleetAssetStatus" AS ENUM ('available', 'booked', 'under_repair', 'sold');

-- CreateEnum
CREATE TYPE "FleetServiceType" AS ENUM ('planned', 'unplanned');

-- CreateEnum
CREATE TYPE "FleetServiceLogState" AS ENUM ('in_progress', 'done');

-- CreateEnum
CREATE TYPE "FleetExpenseType" AS ENUM ('toll', 'parking', 'fine', 'driver_fee', 'accident', 'other');

-- CreateEnum
CREATE TYPE "DocumentCategory" AS ENUM ('packing_list', 'waybill_ack', 'invoice', 'po', 'other');

-- CreateEnum
CREATE TYPE "GeneratedDocumentType" AS ENUM ('waybill', 'work_instruction', 'po_bill', 'gate_pass', 'approval_print');

-- CreateEnum
CREATE TYPE "NotificationChannel" AS ENUM ('email', 'sms', 'push', 'in_app');

-- CreateEnum
CREATE TYPE "NotificationStatus" AS ENUM ('pending', 'sent', 'failed');

-- CreateEnum
CREATE TYPE "DocumentExportStatus" AS ENUM ('success', 'failed');

-- CreateEnum
CREATE TYPE "UsageMeter" AS ENUM ('shipment', 'storage');

-- CreateEnum
CREATE TYPE "PlatformInvoiceStatus" AS ENUM ('draft', 'issued', 'paid', 'failed');

-- CreateEnum
CREATE TYPE "CollectionAttemptStatus" AS ENUM ('pending', 'succeeded', 'failed');

-- CreateTable
CREATE TABLE "tenant" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "baseCurrency" CHAR(3) NOT NULL DEFAULT 'NGN',
    "sessionTimeoutMinutes" INTEGER NOT NULL DEFAULT 30,
    "authOrgId" TEXT,
    "status" "TenantStatus" NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "branch" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "code" TEXT NOT NULL,
    "address" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "branch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "app_user" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "authUserId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "role" "AppUserRole" NOT NULL,
    "branchId" UUID,
    "departmentId" UUID,
    "administrativeSupervisorId" UUID,
    "isDeliveryPerson" BOOLEAN NOT NULL DEFAULT false,
    "isAvailable" BOOLEAN NOT NULL DEFAULT true,
    "signatureImageKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "app_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "department" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "managerUserId" UUID,
    "prefixCode" TEXT,
    "suffixCode" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "department_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_customer" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "email" TEXT,
    "phone" TEXT,
    "address" TEXT,
    "isCarrier" BOOLEAN NOT NULL DEFAULT false,
    "truckRegistration" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_customer_user" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "tenantCustomerId" UUID NOT NULL,
    "authUserId" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_customer_user_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "api_key" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "keyHash" TEXT NOT NULL,
    "scopes" TEXT[],
    "lastUsedAt" TIMESTAMP(3),
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "api_key_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "support_grant" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "platformUser" TEXT NOT NULL,
    "reason" TEXT NOT NULL,
    "expiresAt" TIMESTAMP(3) NOT NULL,
    "revokedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "support_grant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "workflow_template" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "businessLine" "BusinessLine" NOT NULL,
    "memoType" "MemoType" NOT NULL,
    "departmentId" UUID,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "workflow_template_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "templateId" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "stageType" "StageType" NOT NULL DEFAULT 'normal',
    "slaDays" INTEGER NOT NULL DEFAULT 20,
    "branchCondition" JSONB,
    "gates" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_approver" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "stageId" UUID,
    "subStageId" UUID,
    "resolutionType" "ApproverResolutionType" NOT NULL,
    "userId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stage_approver_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_document_requirement" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "stageId" UUID,
    "subStageId" UUID,
    "name" TEXT NOT NULL,
    "required" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stage_document_requirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_invoice_requirement" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "stageId" UUID,
    "subStageId" UUID,
    "description" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stage_invoice_requirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sub_stage" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "stageId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "sequence" INTEGER NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sub_stage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_file" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "parentCaseId" UUID,
    "templateId" UUID NOT NULL,
    "currentStageId" UUID,
    "requesterUserId" UUID NOT NULL,
    "departmentId" UUID,
    "branchId" UUID,
    "tenantCustomerId" UUID,
    "frameAgreementId" UUID,
    "businessLine" "BusinessLine" NOT NULL,
    "memoType" "MemoType" NOT NULL,
    "state" "CaseFileState" NOT NULL DEFAULT 'draft',
    "budgetFrozen" BOOLEAN NOT NULL DEFAULT false,
    "budgetUnfreezeReason" TEXT,
    "crmLeadRef" TEXT,
    "projectRef" TEXT,
    "customerCode" TEXT,
    "customerReference" TEXT,
    "customerProject" TEXT,
    "internalReference" TEXT,
    "blNumber" TEXT,
    "managerSignedBy" UUID,
    "managerSignedOn" TIMESTAMP(3),
    "requesterSignedBy" UUID,
    "requesterSignedOn" TIMESTAMP(3),
    "readyForPayment" BOOLEAN NOT NULL DEFAULT false,
    "isMarkedPaid" BOOLEAN NOT NULL DEFAULT false,
    "paidBy" UUID,
    "paidDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "case_file_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_follower" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "case_follower_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "request_line" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "qtyRequested" DECIMAL(18,4) NOT NULL,
    "qtyUsed" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "toRetire" BOOLEAN NOT NULL DEFAULT false,
    "retired" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "request_line_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consignment_detail" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "businessLine" "BusinessLine" NOT NULL,
    "detail" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consignment_detail_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_attachment" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "r2Key" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "uploadedBy" UUID NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "case_attachment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "consignment_type" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "consignment_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "transport_mode" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "transport_mode_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "hazmat_class" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "hazmat_class_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "oog_type" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "oog_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cargo_type" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cargo_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "travel_type" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "travel_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "license_type" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "license_type_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_instruction" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "description" TEXT NOT NULL,
    "workOrderCode" TEXT,
    "totalWorkPrice" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "work_instruction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "work_instruction_line" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "workInstructionId" UUID NOT NULL,
    "sequence" INTEGER NOT NULL,
    "item" TEXT NOT NULL,
    "workPrice" DECIMAL(18,4) NOT NULL,
    "referenceAgreement" TEXT,
    "poOrQuoteNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "work_instruction_line_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stage_instance" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "stageId" UUID NOT NULL,
    "enteredAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "exitedAt" TIMESTAMP(3),
    "outcome" "StageInstanceOutcome",
    "actingUserId" UUID,
    "comment" TEXT,

    CONSTRAINT "stage_instance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "routing_event" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "type" "RoutingEventType" NOT NULL,
    "targetUserId" UUID,
    "targetStageId" UUID,
    "reason" TEXT,
    "actorUserId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "routing_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "picking" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "direction" "PickingDirection" NOT NULL,
    "state" "PickingState" NOT NULL DEFAULT 'draft',
    "dispatchType" "DispatchType",
    "caseFileId" UUID,
    "tenantCustomerId" UUID NOT NULL,
    "shipmentGroupId" UUID,
    "carrierId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "picking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "picking_source" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "dispatchPickingId" UUID NOT NULL,
    "receiptPickingId" UUID NOT NULL,

    CONSTRAINT "picking_source_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "location" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "zoneType" "ZoneType" NOT NULL,
    "areaSqm" DECIMAL(18,4) NOT NULL,
    "parentLocationId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "location_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "stored_item" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "productId" TEXT NOT NULL,
    "locationId" UUID NOT NULL,
    "tenantCustomerId" UUID NOT NULL,
    "customerPoRef" TEXT,
    "qty" DECIMAL(18,4) NOT NULL,
    "lengthM" DECIMAL(10,4),
    "widthM" DECIMAL(10,4),
    "heightM" DECIMAL(10,4),
    "weightKg" DECIMAL(10,4),
    "areaSqm" DECIMAL(18,4),
    "volumeM3" DECIMAL(18,4),
    "dangerous" BOOLEAN NOT NULL DEFAULT false,
    "temperatureSensitive" BOOLEAN NOT NULL DEFAULT false,
    "critical" BOOLEAN NOT NULL DEFAULT false,
    "osd" BOOLEAN NOT NULL DEFAULT false,
    "receiptId" UUID NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "dispatchedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "stored_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "dispatch_audit" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "dispatchId" UUID NOT NULL,
    "receiptId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "qtyBefore" DECIMAL(18,4) NOT NULL,
    "qtyDispatched" DECIMAL(18,4) NOT NULL,
    "qtyAfter" DECIMAL(18,4) NOT NULL,
    "actorUserId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "dispatch_audit_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "putaway_tracking" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "storedItemId" UUID NOT NULL,
    "state" "PutawayState" NOT NULL DEFAULT 'pending_print',
    "expectedLocationId" UUID,
    "scannedLocationId" UUID,
    "qrKey" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "putaway_tracking_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_group" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "tenantCustomerId" UUID NOT NULL,
    "type" "ShipmentGroupType" NOT NULL,
    "name" TEXT NOT NULL,
    "etd" TIMESTAMP(3),
    "eta" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipment_group_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prepaid_storage" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "tenantCustomerId" UUID NOT NULL,
    "containerRef" TEXT NOT NULL,
    "flatRate" DECIMAL(18,4) NOT NULL,
    "period" TEXT NOT NULL,
    "photos" TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "prepaid_storage_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "prepaid_storage_item" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "prepaidStorageId" UUID NOT NULL,
    "storedItemId" UUID NOT NULL,

    CONSTRAINT "prepaid_storage_item_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "storage_band_config" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "tenantCustomerId" UUID NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "storage_band_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "storage_band_line" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "storageBandConfigId" UUID NOT NULL,
    "bandFrom" DECIMAL(18,4) NOT NULL,
    "bandTo" DECIMAL(18,4),
    "rate" DECIMAL(18,4) NOT NULL,

    CONSTRAINT "storage_band_line_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "negative_stock_policy" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "level" "NegativeStockLevel" NOT NULL,
    "refId" TEXT NOT NULL,
    "disallowNegative" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "negative_stock_policy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_clearance" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "afsNumber" TEXT NOT NULL,
    "shippingFileNumber" TEXT,
    "poNumber" TEXT,
    "coordinatorId" UUID,
    "awbBlNumber" TEXT NOT NULL,
    "pieceCount" INTEGER,
    "containerCount20" INTEGER NOT NULL DEFAULT 0,
    "containerCount40" INTEGER NOT NULL DEFAULT 0,
    "weightKg" DECIMAL(18,4),
    "modeOfTransport" "ModeOfTransport" NOT NULL,
    "deliveryLocation" TEXT,
    "stage" "ClearanceStage" NOT NULL DEFAULT 'afs_received',
    "dateAfsReceived" TIMESTAMP(3),
    "datePreRelease" TIMESTAMP(3),
    "dateIdecIssued" TIMESTAMP(3),
    "dateExamination" TIMESTAMP(3),
    "dateDelivered" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipment_clearance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "clearance_stage_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "shipmentClearanceId" UUID NOT NULL,
    "fromStage" "ClearanceStage",
    "toStage" "ClearanceStage" NOT NULL,
    "changedBy" UUID NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "overrideReason" TEXT,

    CONSTRAINT "clearance_stage_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_debit_note" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "shipmentClearanceId" UUID NOT NULL,
    "dnReference" TEXT NOT NULL,
    "amount" DECIMAL(18,4) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "draftDnIssuedDate" TIMESTAMP(3),
    "incorporationLetterReceivedDate" TIMESTAMP(3),
    "dnAssessmentReceivedDate" TIMESTAMP(3),
    "dnAdviceSentDate" TIMESTAMP(3),
    "dnPaidDate" TIMESTAMP(3),
    "notes" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "shipment_debit_note_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "shipment_status_remark" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "shipmentClearanceId" UUID NOT NULL,
    "remark" TEXT NOT NULL,
    "userId" UUID NOT NULL,
    "remarkAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "shipment_status_remark_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "frame_agreement" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "agreementNo" TEXT NOT NULL,
    "revisionNo" INTEGER NOT NULL DEFAULT 0,
    "currency" CHAR(3) NOT NULL,
    "budgetCeiling" DECIMAL(18,4) NOT NULL,
    "status" "FrameAgreementStatus" NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "frame_agreement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "frame_agreement_customer" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "frameAgreementId" UUID NOT NULL,
    "tenantCustomerId" UUID NOT NULL,

    CONSTRAINT "frame_agreement_customer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "agreement_consumption" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "frameAgreementId" UUID NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "committed" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "invoiced" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "paid" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "agreement_consumption_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "account" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "type" "AccountType" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "account_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "code" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journal_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_entry" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "journalId" UUID NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "reference" TEXT,
    "caseFileId" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "journal_entry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "journal_line" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "journalEntryId" UUID NOT NULL,
    "accountId" UUID NOT NULL,
    "debit" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "credit" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "currency" CHAR(3) NOT NULL,
    "analyticAccountId" TEXT,

    CONSTRAINT "journal_line_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "purchase_order" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID,
    "vendorId" UUID NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "amount" DECIMAL(18,4) NOT NULL,
    "state" "PurchaseOrderState" NOT NULL DEFAULT 'draft',
    "managerSignedBy" UUID,
    "managerSignedOn" TIMESTAMP(3),
    "requesterSignedBy" UUID,
    "requesterSignedOn" TIMESTAMP(3),
    "readyForPayment" BOOLEAN NOT NULL DEFAULT false,
    "isMarkedPaid" BOOLEAN NOT NULL DEFAULT false,
    "paidBy" UUID,
    "paidDate" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "purchase_order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sale_order" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID,
    "tenantCustomerId" UUID NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "amount" DECIMAL(18,4) NOT NULL,
    "state" "SaleOrderState" NOT NULL DEFAULT 'draft',
    "customerCode" TEXT,
    "customerReference" TEXT,
    "customerProject" TEXT,
    "internalReference" TEXT,
    "blNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sale_order_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "invoice" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID,
    "saleOrderId" UUID,
    "tenantCustomerId" UUID NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "amount" DECIMAL(18,4) NOT NULL,
    "state" "InvoiceState" NOT NULL DEFAULT 'draft',
    "postedAt" TIMESTAMP(3),
    "customerCode" TEXT,
    "customerReference" TEXT,
    "customerProject" TEXT,
    "internalReference" TEXT,
    "blNumber" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "bill" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "purchaseOrderId" UUID,
    "vendorId" UUID NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "amount" DECIMAL(18,4) NOT NULL,
    "state" "BillState" NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "bill_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "direction" "PaymentDirection" NOT NULL,
    "amount" DECIMAL(18,4) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "method" TEXT NOT NULL,
    "relatedInvoiceId" UUID,
    "relatedBillId" UUID,
    "isInternalTransfer" BOOLEAN NOT NULL DEFAULT false,
    "date" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "payment_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "case_po_cost_lock" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "poId" UUID NOT NULL,
    "originalRate" DECIMAL(18,8) NOT NULL,
    "lockedRate" DECIMAL(18,8) NOT NULL,
    "lockedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "sourceInvoiceId" UUID NOT NULL,

    CONSTRAINT "case_po_cost_lock_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "vendor_profit_share_config" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "vendorId" UUID NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "profitSharePct" DECIMAL(5,2) NOT NULL,
    "withholdingTaxPct" DECIMAL(5,2) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "vendor_profit_share_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_loan" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "loanType" TEXT NOT NULL,
    "amount" DECIMAL(18,4) NOT NULL,
    "numPeriods" INTEGER NOT NULL,
    "periodLength" TEXT NOT NULL,
    "startDate" TIMESTAMP(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "staff_loan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "staff_loan_amortization_line" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "staffLoanId" UUID NOT NULL,
    "periodNumber" INTEGER NOT NULL,
    "dueDate" TIMESTAMP(3) NOT NULL,
    "amount" DECIMAL(18,4) NOT NULL,
    "paid" BOOLEAN NOT NULL DEFAULT false,

    CONSTRAINT "staff_loan_amortization_line_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "cash_advance" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "amount" DECIMAL(18,4) NOT NULL,
    "retired" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "cash_advance_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "soe_retirement" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "cashAdvanceId" UUID NOT NULL,
    "caseFileId" UUID NOT NULL,
    "lineDescription" TEXT NOT NULL,
    "amountRequested" DECIMAL(18,4) NOT NULL,
    "amountUsed" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "toRetire" BOOLEAN NOT NULL DEFAULT false,
    "retired" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "soe_retirement_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_schedule" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "exportFileKey" TEXT,
    "bankContact" TEXT,
    "status" "PaymentScheduleStatus" NOT NULL DEFAULT 'draft',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "payment_schedule_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "payment_schedule_invoice" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "paymentScheduleId" UUID NOT NULL,
    "invoiceId" UUID NOT NULL,

    CONSTRAINT "payment_schedule_invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fx_rate_policy" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "provider" TEXT NOT NULL,
    "stalenessHours" INTEGER NOT NULL,
    "fallbackBehavior" "FxFallbackBehavior" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fx_rate_policy_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fleet_asset" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "assetCode" TEXT NOT NULL,
    "assetType" "FleetAssetType" NOT NULL,
    "make" TEXT,
    "model" TEXT,
    "year" INTEGER,
    "vinSerialNumber" TEXT,
    "tankCapacity" DECIMAL(10,2),
    "fuelType" "FuelType" NOT NULL DEFAULT 'none',
    "garageLocation" TEXT,
    "insuranceCompany" TEXT,
    "insurancePolicyNumber" TEXT,
    "ownershipStatus" "OwnershipStatus" NOT NULL DEFAULT 'owned',
    "status" "FleetAssetStatus" NOT NULL DEFAULT 'available',
    "lastOdometer" DECIMAL(12,2) NOT NULL DEFAULT 0,
    "currentDriverId" UUID,
    "analyticAccountId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fleet_asset_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fleet_asset_fuel_log" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "assetId" UUID NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "cost" DECIMAL(18,4),
    "currency" CHAR(3),
    "odometer" DECIMAL(12,2) NOT NULL,
    "volume" DECIMAL(12,2) NOT NULL,
    "accountMoveId" TEXT,

    CONSTRAINT "fleet_asset_fuel_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fleet_asset_service_log" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "assetId" UUID NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "cost" DECIMAL(18,4),
    "currency" CHAR(3),
    "serviceType" "FleetServiceType" NOT NULL,
    "odometer" DECIMAL(12,2) NOT NULL,
    "location" TEXT,
    "vendorId" UUID,
    "state" "FleetServiceLogState" NOT NULL DEFAULT 'in_progress',
    "accountMoveId" TEXT,

    CONSTRAINT "fleet_asset_service_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fleet_asset_expense_log" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "assetId" UUID NOT NULL,
    "date" TIMESTAMP(3) NOT NULL,
    "cost" DECIMAL(18,4),
    "currency" CHAR(3),
    "expenseType" "FleetExpenseType" NOT NULL,
    "description" TEXT,
    "accountMoveId" TEXT,

    CONSTRAINT "fleet_asset_expense_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fleet_asset_driver_history" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "assetId" UUID NOT NULL,
    "driverId" UUID NOT NULL,
    "dateStart" TIMESTAMP(3) NOT NULL,
    "dateEnd" TIMESTAMP(3),
    "notes" TEXT,

    CONSTRAINT "fleet_asset_driver_history_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fleet_asset_budget" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "assetId" UUID NOT NULL,
    "year" INTEGER NOT NULL,
    "plannedServiceBudget" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "unplannedServiceBudget" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "fuelBudget" DECIMAL(18,4) NOT NULL DEFAULT 0,
    "otherExpenseBudget" DECIMAL(18,4) NOT NULL DEFAULT 0,

    CONSTRAINT "fleet_asset_budget_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "fleet_accounting_config" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "expenseAccountId" TEXT NOT NULL,
    "clearingAccountId" TEXT NOT NULL,
    "journalId" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "fleet_accounting_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_folder" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "caseFileId" UUID,
    "parentFolderId" UUID,
    "name" TEXT NOT NULL,
    "recurrence" JSONB,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "document_folder_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "folderId" UUID,
    "caseFileId" UUID,
    "category" "DocumentCategory" NOT NULL DEFAULT 'other',
    "r2Key" TEXT NOT NULL,
    "fileName" TEXT NOT NULL,
    "uploadedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "generated_document" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "type" "GeneratedDocumentType" NOT NULL,
    "caseFileId" UUID,
    "r2Key" TEXT NOT NULL,
    "qrPayload" TEXT,
    "generatedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "generated_document_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "notification_log" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "channel" "NotificationChannel" NOT NULL,
    "recipient" TEXT NOT NULL,
    "template" TEXT NOT NULL,
    "status" "NotificationStatus" NOT NULL DEFAULT 'pending',
    "sentAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "notification_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "sharepoint_export_config" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "clientId" TEXT NOT NULL,
    "clientSecret" TEXT NOT NULL,
    "siteHostname" TEXT NOT NULL,
    "sitePath" TEXT NOT NULL,
    "driveName" TEXT NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "sharepoint_export_config_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "document_export_log" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "userId" UUID NOT NULL,
    "exportDate" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "caseFileId" UUID,
    "folderId" UUID,
    "destination" TEXT NOT NULL,
    "documentCount" INTEGER NOT NULL,
    "status" "DocumentExportStatus" NOT NULL,
    "errorMessage" TEXT,

    CONSTRAINT "document_export_log_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "plan" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "name" TEXT NOT NULL,
    "baseFee" DECIMAL(18,4) NOT NULL,
    "perShipmentRate" DECIMAL(18,4) NOT NULL,
    "perStorageUnitRate" DECIMAL(18,4) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "plan_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tenant_subscription" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "planId" UUID NOT NULL,
    "cycleAnchor" TIMESTAMP(3) NOT NULL,
    "paymentAuthorizationRef" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "tenant_subscription_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usage_event" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "meter" "UsageMeter" NOT NULL,
    "quantity" DECIMAL(18,4) NOT NULL,
    "sourceRef" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "usage_event_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "usage_period_aggregate" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "meter" "UsageMeter" NOT NULL,
    "totalQuantity" DECIMAL(18,4) NOT NULL,

    CONSTRAINT "usage_period_aggregate_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "platform_invoice" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "periodStart" TIMESTAMP(3) NOT NULL,
    "periodEnd" TIMESTAMP(3) NOT NULL,
    "amount" DECIMAL(18,4) NOT NULL,
    "currency" CHAR(3) NOT NULL,
    "status" "PlatformInvoiceStatus" NOT NULL DEFAULT 'draft',
    "issuedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "platform_invoice_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "collection_attempt" (
    "id" UUID NOT NULL DEFAULT gen_random_uuid(),
    "tenantId" UUID NOT NULL,
    "platformInvoiceId" UUID NOT NULL,
    "attemptedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "status" "CollectionAttemptStatus" NOT NULL,
    "providerRef" TEXT,
    "errorMessage" TEXT,

    CONSTRAINT "collection_attempt_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "tenant_slug_key" ON "tenant"("slug");

-- CreateIndex
CREATE INDEX "branch_tenantId_idx" ON "branch"("tenantId");

-- CreateIndex
CREATE INDEX "app_user_tenantId_idx" ON "app_user"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "app_user_tenantId_authUserId_key" ON "app_user"("tenantId", "authUserId");

-- CreateIndex
CREATE INDEX "department_tenantId_idx" ON "department"("tenantId");

-- CreateIndex
CREATE INDEX "tenant_customer_tenantId_idx" ON "tenant_customer"("tenantId");

-- CreateIndex
CREATE INDEX "tenant_customer_user_tenantId_idx" ON "tenant_customer_user"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "tenant_customer_user_tenantId_authUserId_key" ON "tenant_customer_user"("tenantId", "authUserId");

-- CreateIndex
CREATE INDEX "api_key_tenantId_idx" ON "api_key"("tenantId");

-- CreateIndex
CREATE INDEX "support_grant_tenantId_idx" ON "support_grant"("tenantId");

-- CreateIndex
CREATE INDEX "workflow_template_tenantId_idx" ON "workflow_template"("tenantId");

-- CreateIndex
CREATE INDEX "stage_tenantId_idx" ON "stage"("tenantId");

-- CreateIndex
CREATE INDEX "stage_templateId_idx" ON "stage"("templateId");

-- CreateIndex
CREATE INDEX "stage_approver_tenantId_idx" ON "stage_approver"("tenantId");

-- CreateIndex
CREATE INDEX "stage_document_requirement_tenantId_idx" ON "stage_document_requirement"("tenantId");

-- CreateIndex
CREATE INDEX "stage_invoice_requirement_tenantId_idx" ON "stage_invoice_requirement"("tenantId");

-- CreateIndex
CREATE INDEX "sub_stage_tenantId_idx" ON "sub_stage"("tenantId");

-- CreateIndex
CREATE INDEX "case_file_tenantId_idx" ON "case_file"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "case_file_tenantId_code_key" ON "case_file"("tenantId", "code");

-- CreateIndex
CREATE INDEX "case_follower_tenantId_idx" ON "case_follower"("tenantId");

-- CreateIndex
CREATE INDEX "request_line_tenantId_idx" ON "request_line"("tenantId");

-- CreateIndex
CREATE INDEX "consignment_detail_tenantId_idx" ON "consignment_detail"("tenantId");

-- CreateIndex
CREATE INDEX "case_attachment_tenantId_idx" ON "case_attachment"("tenantId");

-- CreateIndex
CREATE INDEX "consignment_type_tenantId_idx" ON "consignment_type"("tenantId");

-- CreateIndex
CREATE INDEX "transport_mode_tenantId_idx" ON "transport_mode"("tenantId");

-- CreateIndex
CREATE INDEX "hazmat_class_tenantId_idx" ON "hazmat_class"("tenantId");

-- CreateIndex
CREATE INDEX "oog_type_tenantId_idx" ON "oog_type"("tenantId");

-- CreateIndex
CREATE INDEX "cargo_type_tenantId_idx" ON "cargo_type"("tenantId");

-- CreateIndex
CREATE INDEX "travel_type_tenantId_idx" ON "travel_type"("tenantId");

-- CreateIndex
CREATE INDEX "license_type_tenantId_idx" ON "license_type"("tenantId");

-- CreateIndex
CREATE INDEX "work_instruction_tenantId_idx" ON "work_instruction"("tenantId");

-- CreateIndex
CREATE INDEX "work_instruction_line_tenantId_idx" ON "work_instruction_line"("tenantId");

-- CreateIndex
CREATE INDEX "stage_instance_tenantId_idx" ON "stage_instance"("tenantId");

-- CreateIndex
CREATE INDEX "routing_event_tenantId_idx" ON "routing_event"("tenantId");

-- CreateIndex
CREATE INDEX "picking_tenantId_idx" ON "picking"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "picking_source_dispatchPickingId_receiptPickingId_key" ON "picking_source"("dispatchPickingId", "receiptPickingId");

-- CreateIndex
CREATE INDEX "location_tenantId_idx" ON "location"("tenantId");

-- CreateIndex
CREATE INDEX "stored_item_tenantId_idx" ON "stored_item"("tenantId");

-- CreateIndex
CREATE INDEX "dispatch_audit_tenantId_idx" ON "dispatch_audit"("tenantId");

-- CreateIndex
CREATE INDEX "putaway_tracking_tenantId_idx" ON "putaway_tracking"("tenantId");

-- CreateIndex
CREATE INDEX "shipment_group_tenantId_idx" ON "shipment_group"("tenantId");

-- CreateIndex
CREATE INDEX "prepaid_storage_tenantId_idx" ON "prepaid_storage"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "prepaid_storage_item_prepaidStorageId_storedItemId_key" ON "prepaid_storage_item"("prepaidStorageId", "storedItemId");

-- CreateIndex
CREATE INDEX "storage_band_config_tenantId_idx" ON "storage_band_config"("tenantId");

-- CreateIndex
CREATE INDEX "storage_band_line_tenantId_idx" ON "storage_band_line"("tenantId");

-- CreateIndex
CREATE INDEX "negative_stock_policy_tenantId_idx" ON "negative_stock_policy"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "negative_stock_policy_tenantId_level_refId_key" ON "negative_stock_policy"("tenantId", "level", "refId");

-- CreateIndex
CREATE INDEX "shipment_clearance_tenantId_idx" ON "shipment_clearance"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "shipment_clearance_caseFileId_awbBlNumber_key" ON "shipment_clearance"("caseFileId", "awbBlNumber");

-- CreateIndex
CREATE INDEX "clearance_stage_history_tenantId_idx" ON "clearance_stage_history"("tenantId");

-- CreateIndex
CREATE INDEX "shipment_debit_note_tenantId_idx" ON "shipment_debit_note"("tenantId");

-- CreateIndex
CREATE INDEX "shipment_status_remark_tenantId_idx" ON "shipment_status_remark"("tenantId");

-- CreateIndex
CREATE INDEX "frame_agreement_tenantId_idx" ON "frame_agreement"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "frame_agreement_tenantId_agreementNo_revisionNo_key" ON "frame_agreement"("tenantId", "agreementNo", "revisionNo");

-- CreateIndex
CREATE UNIQUE INDEX "frame_agreement_customer_frameAgreementId_tenantCustomerId_key" ON "frame_agreement_customer"("frameAgreementId", "tenantCustomerId");

-- CreateIndex
CREATE INDEX "agreement_consumption_tenantId_idx" ON "agreement_consumption"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "agreement_consumption_frameAgreementId_currency_key" ON "agreement_consumption"("frameAgreementId", "currency");

-- CreateIndex
CREATE INDEX "account_tenantId_idx" ON "account"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "account_tenantId_code_key" ON "account"("tenantId", "code");

-- CreateIndex
CREATE INDEX "journal_tenantId_idx" ON "journal"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "journal_tenantId_code_key" ON "journal"("tenantId", "code");

-- CreateIndex
CREATE INDEX "journal_entry_tenantId_idx" ON "journal_entry"("tenantId");

-- CreateIndex
CREATE INDEX "journal_line_tenantId_idx" ON "journal_line"("tenantId");

-- CreateIndex
CREATE INDEX "purchase_order_tenantId_idx" ON "purchase_order"("tenantId");

-- CreateIndex
CREATE INDEX "sale_order_tenantId_idx" ON "sale_order"("tenantId");

-- CreateIndex
CREATE INDEX "invoice_tenantId_idx" ON "invoice"("tenantId");

-- CreateIndex
CREATE INDEX "bill_tenantId_idx" ON "bill"("tenantId");

-- CreateIndex
CREATE INDEX "payment_tenantId_idx" ON "payment"("tenantId");

-- CreateIndex
CREATE INDEX "case_po_cost_lock_tenantId_idx" ON "case_po_cost_lock"("tenantId");

-- CreateIndex
CREATE INDEX "vendor_profit_share_config_tenantId_idx" ON "vendor_profit_share_config"("tenantId");

-- CreateIndex
CREATE INDEX "staff_loan_tenantId_idx" ON "staff_loan"("tenantId");

-- CreateIndex
CREATE INDEX "staff_loan_amortization_line_tenantId_idx" ON "staff_loan_amortization_line"("tenantId");

-- CreateIndex
CREATE INDEX "cash_advance_tenantId_idx" ON "cash_advance"("tenantId");

-- CreateIndex
CREATE INDEX "soe_retirement_tenantId_idx" ON "soe_retirement"("tenantId");

-- CreateIndex
CREATE INDEX "payment_schedule_tenantId_idx" ON "payment_schedule"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "payment_schedule_invoice_paymentScheduleId_invoiceId_key" ON "payment_schedule_invoice"("paymentScheduleId", "invoiceId");

-- CreateIndex
CREATE INDEX "fx_rate_policy_tenantId_idx" ON "fx_rate_policy"("tenantId");

-- CreateIndex
CREATE INDEX "fleet_asset_tenantId_idx" ON "fleet_asset"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "fleet_asset_tenantId_assetCode_key" ON "fleet_asset"("tenantId", "assetCode");

-- CreateIndex
CREATE INDEX "fleet_asset_fuel_log_tenantId_idx" ON "fleet_asset_fuel_log"("tenantId");

-- CreateIndex
CREATE INDEX "fleet_asset_service_log_tenantId_idx" ON "fleet_asset_service_log"("tenantId");

-- CreateIndex
CREATE INDEX "fleet_asset_expense_log_tenantId_idx" ON "fleet_asset_expense_log"("tenantId");

-- CreateIndex
CREATE INDEX "fleet_asset_driver_history_tenantId_idx" ON "fleet_asset_driver_history"("tenantId");

-- CreateIndex
CREATE INDEX "fleet_asset_budget_tenantId_idx" ON "fleet_asset_budget"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "fleet_asset_budget_assetId_year_key" ON "fleet_asset_budget"("assetId", "year");

-- CreateIndex
CREATE INDEX "fleet_accounting_config_tenantId_idx" ON "fleet_accounting_config"("tenantId");

-- CreateIndex
CREATE INDEX "document_folder_tenantId_idx" ON "document_folder"("tenantId");

-- CreateIndex
CREATE INDEX "document_tenantId_idx" ON "document"("tenantId");

-- CreateIndex
CREATE INDEX "generated_document_tenantId_idx" ON "generated_document"("tenantId");

-- CreateIndex
CREATE INDEX "notification_log_tenantId_idx" ON "notification_log"("tenantId");

-- CreateIndex
CREATE INDEX "sharepoint_export_config_tenantId_idx" ON "sharepoint_export_config"("tenantId");

-- CreateIndex
CREATE INDEX "document_export_log_tenantId_idx" ON "document_export_log"("tenantId");

-- CreateIndex
CREATE INDEX "tenant_subscription_tenantId_idx" ON "tenant_subscription"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "usage_event_idempotencyKey_key" ON "usage_event"("idempotencyKey");

-- CreateIndex
CREATE INDEX "usage_event_tenantId_idx" ON "usage_event"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "usage_period_aggregate_tenantId_periodStart_periodEnd_meter_key" ON "usage_period_aggregate"("tenantId", "periodStart", "periodEnd", "meter");

-- CreateIndex
CREATE INDEX "platform_invoice_tenantId_idx" ON "platform_invoice"("tenantId");

-- CreateIndex
CREATE INDEX "collection_attempt_tenantId_idx" ON "collection_attempt"("tenantId");

-- AddForeignKey
ALTER TABLE "branch" ADD CONSTRAINT "branch_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_user" ADD CONSTRAINT "app_user_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_user" ADD CONSTRAINT "app_user_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_user" ADD CONSTRAINT "app_user_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "app_user" ADD CONSTRAINT "app_user_administrativeSupervisorId_fkey" FOREIGN KEY ("administrativeSupervisorId") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department" ADD CONSTRAINT "department_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "department" ADD CONSTRAINT "department_managerUserId_fkey" FOREIGN KEY ("managerUserId") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_customer" ADD CONSTRAINT "tenant_customer_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_customer_user" ADD CONSTRAINT "tenant_customer_user_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_customer_user" ADD CONSTRAINT "tenant_customer_user_tenantCustomerId_fkey" FOREIGN KEY ("tenantCustomerId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_key" ADD CONSTRAINT "api_key_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "api_key" ADD CONSTRAINT "api_key_userId_fkey" FOREIGN KEY ("userId") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "support_grant" ADD CONSTRAINT "support_grant_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_template" ADD CONSTRAINT "workflow_template_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "workflow_template" ADD CONSTRAINT "workflow_template_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage" ADD CONSTRAINT "stage_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage" ADD CONSTRAINT "stage_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "workflow_template"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_approver" ADD CONSTRAINT "stage_approver_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_approver" ADD CONSTRAINT "stage_approver_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "stage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_approver" ADD CONSTRAINT "stage_approver_subStageId_fkey" FOREIGN KEY ("subStageId") REFERENCES "sub_stage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_approver" ADD CONSTRAINT "stage_approver_userId_fkey" FOREIGN KEY ("userId") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_document_requirement" ADD CONSTRAINT "stage_document_requirement_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_document_requirement" ADD CONSTRAINT "stage_document_requirement_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "stage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_document_requirement" ADD CONSTRAINT "stage_document_requirement_subStageId_fkey" FOREIGN KEY ("subStageId") REFERENCES "sub_stage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_invoice_requirement" ADD CONSTRAINT "stage_invoice_requirement_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_invoice_requirement" ADD CONSTRAINT "stage_invoice_requirement_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "stage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_invoice_requirement" ADD CONSTRAINT "stage_invoice_requirement_subStageId_fkey" FOREIGN KEY ("subStageId") REFERENCES "sub_stage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_stage" ADD CONSTRAINT "sub_stage_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sub_stage" ADD CONSTRAINT "sub_stage_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "stage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_parentCaseId_fkey" FOREIGN KEY ("parentCaseId") REFERENCES "case_file"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_templateId_fkey" FOREIGN KEY ("templateId") REFERENCES "workflow_template"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_currentStageId_fkey" FOREIGN KEY ("currentStageId") REFERENCES "stage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_requesterUserId_fkey" FOREIGN KEY ("requesterUserId") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_departmentId_fkey" FOREIGN KEY ("departmentId") REFERENCES "department"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_tenantCustomerId_fkey" FOREIGN KEY ("tenantCustomerId") REFERENCES "tenant_customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_frameAgreementId_fkey" FOREIGN KEY ("frameAgreementId") REFERENCES "frame_agreement"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_managerSignedBy_fkey" FOREIGN KEY ("managerSignedBy") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_requesterSignedBy_fkey" FOREIGN KEY ("requesterSignedBy") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_file" ADD CONSTRAINT "case_file_paidBy_fkey" FOREIGN KEY ("paidBy") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_follower" ADD CONSTRAINT "case_follower_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_follower" ADD CONSTRAINT "case_follower_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_follower" ADD CONSTRAINT "case_follower_userId_fkey" FOREIGN KEY ("userId") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "request_line" ADD CONSTRAINT "request_line_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "request_line" ADD CONSTRAINT "request_line_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consignment_detail" ADD CONSTRAINT "consignment_detail_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consignment_detail" ADD CONSTRAINT "consignment_detail_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_attachment" ADD CONSTRAINT "case_attachment_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_attachment" ADD CONSTRAINT "case_attachment_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_attachment" ADD CONSTRAINT "case_attachment_uploadedBy_fkey" FOREIGN KEY ("uploadedBy") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "consignment_type" ADD CONSTRAINT "consignment_type_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "transport_mode" ADD CONSTRAINT "transport_mode_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "hazmat_class" ADD CONSTRAINT "hazmat_class_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "oog_type" ADD CONSTRAINT "oog_type_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cargo_type" ADD CONSTRAINT "cargo_type_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "travel_type" ADD CONSTRAINT "travel_type_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "license_type" ADD CONSTRAINT "license_type_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_instruction" ADD CONSTRAINT "work_instruction_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_instruction" ADD CONSTRAINT "work_instruction_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_instruction_line" ADD CONSTRAINT "work_instruction_line_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "work_instruction_line" ADD CONSTRAINT "work_instruction_line_workInstructionId_fkey" FOREIGN KEY ("workInstructionId") REFERENCES "work_instruction"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_instance" ADD CONSTRAINT "stage_instance_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_instance" ADD CONSTRAINT "stage_instance_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_instance" ADD CONSTRAINT "stage_instance_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "stage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stage_instance" ADD CONSTRAINT "stage_instance_actingUserId_fkey" FOREIGN KEY ("actingUserId") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routing_event" ADD CONSTRAINT "routing_event_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routing_event" ADD CONSTRAINT "routing_event_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routing_event" ADD CONSTRAINT "routing_event_targetUserId_fkey" FOREIGN KEY ("targetUserId") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routing_event" ADD CONSTRAINT "routing_event_targetStageId_fkey" FOREIGN KEY ("targetStageId") REFERENCES "stage"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "routing_event" ADD CONSTRAINT "routing_event_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "picking" ADD CONSTRAINT "picking_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "picking" ADD CONSTRAINT "picking_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "picking" ADD CONSTRAINT "picking_tenantCustomerId_fkey" FOREIGN KEY ("tenantCustomerId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "picking" ADD CONSTRAINT "picking_shipmentGroupId_fkey" FOREIGN KEY ("shipmentGroupId") REFERENCES "shipment_group"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "picking" ADD CONSTRAINT "picking_carrierId_fkey" FOREIGN KEY ("carrierId") REFERENCES "tenant_customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "picking_source" ADD CONSTRAINT "picking_source_dispatchPickingId_fkey" FOREIGN KEY ("dispatchPickingId") REFERENCES "picking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "picking_source" ADD CONSTRAINT "picking_source_receiptPickingId_fkey" FOREIGN KEY ("receiptPickingId") REFERENCES "picking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "location" ADD CONSTRAINT "location_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "location" ADD CONSTRAINT "location_parentLocationId_fkey" FOREIGN KEY ("parentLocationId") REFERENCES "location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stored_item" ADD CONSTRAINT "stored_item_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stored_item" ADD CONSTRAINT "stored_item_locationId_fkey" FOREIGN KEY ("locationId") REFERENCES "location"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stored_item" ADD CONSTRAINT "stored_item_tenantCustomerId_fkey" FOREIGN KEY ("tenantCustomerId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "stored_item" ADD CONSTRAINT "stored_item_receiptId_fkey" FOREIGN KEY ("receiptId") REFERENCES "picking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_audit" ADD CONSTRAINT "dispatch_audit_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_audit" ADD CONSTRAINT "dispatch_audit_dispatchId_fkey" FOREIGN KEY ("dispatchId") REFERENCES "picking"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "dispatch_audit" ADD CONSTRAINT "dispatch_audit_actorUserId_fkey" FOREIGN KEY ("actorUserId") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "putaway_tracking" ADD CONSTRAINT "putaway_tracking_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "putaway_tracking" ADD CONSTRAINT "putaway_tracking_storedItemId_fkey" FOREIGN KEY ("storedItemId") REFERENCES "stored_item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "putaway_tracking" ADD CONSTRAINT "putaway_tracking_expectedLocationId_fkey" FOREIGN KEY ("expectedLocationId") REFERENCES "location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "putaway_tracking" ADD CONSTRAINT "putaway_tracking_scannedLocationId_fkey" FOREIGN KEY ("scannedLocationId") REFERENCES "location"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_group" ADD CONSTRAINT "shipment_group_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_group" ADD CONSTRAINT "shipment_group_tenantCustomerId_fkey" FOREIGN KEY ("tenantCustomerId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prepaid_storage" ADD CONSTRAINT "prepaid_storage_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prepaid_storage" ADD CONSTRAINT "prepaid_storage_tenantCustomerId_fkey" FOREIGN KEY ("tenantCustomerId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prepaid_storage_item" ADD CONSTRAINT "prepaid_storage_item_prepaidStorageId_fkey" FOREIGN KEY ("prepaidStorageId") REFERENCES "prepaid_storage"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "prepaid_storage_item" ADD CONSTRAINT "prepaid_storage_item_storedItemId_fkey" FOREIGN KEY ("storedItemId") REFERENCES "stored_item"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "storage_band_config" ADD CONSTRAINT "storage_band_config_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "storage_band_config" ADD CONSTRAINT "storage_band_config_tenantCustomerId_fkey" FOREIGN KEY ("tenantCustomerId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "storage_band_line" ADD CONSTRAINT "storage_band_line_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "storage_band_line" ADD CONSTRAINT "storage_band_line_storageBandConfigId_fkey" FOREIGN KEY ("storageBandConfigId") REFERENCES "storage_band_config"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "negative_stock_policy" ADD CONSTRAINT "negative_stock_policy_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_clearance" ADD CONSTRAINT "shipment_clearance_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_clearance" ADD CONSTRAINT "shipment_clearance_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_clearance" ADD CONSTRAINT "shipment_clearance_coordinatorId_fkey" FOREIGN KEY ("coordinatorId") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clearance_stage_history" ADD CONSTRAINT "clearance_stage_history_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clearance_stage_history" ADD CONSTRAINT "clearance_stage_history_shipmentClearanceId_fkey" FOREIGN KEY ("shipmentClearanceId") REFERENCES "shipment_clearance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "clearance_stage_history" ADD CONSTRAINT "clearance_stage_history_changedBy_fkey" FOREIGN KEY ("changedBy") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_debit_note" ADD CONSTRAINT "shipment_debit_note_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_debit_note" ADD CONSTRAINT "shipment_debit_note_shipmentClearanceId_fkey" FOREIGN KEY ("shipmentClearanceId") REFERENCES "shipment_clearance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_status_remark" ADD CONSTRAINT "shipment_status_remark_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_status_remark" ADD CONSTRAINT "shipment_status_remark_shipmentClearanceId_fkey" FOREIGN KEY ("shipmentClearanceId") REFERENCES "shipment_clearance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "shipment_status_remark" ADD CONSTRAINT "shipment_status_remark_userId_fkey" FOREIGN KEY ("userId") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "frame_agreement" ADD CONSTRAINT "frame_agreement_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "frame_agreement_customer" ADD CONSTRAINT "frame_agreement_customer_frameAgreementId_fkey" FOREIGN KEY ("frameAgreementId") REFERENCES "frame_agreement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "frame_agreement_customer" ADD CONSTRAINT "frame_agreement_customer_tenantCustomerId_fkey" FOREIGN KEY ("tenantCustomerId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agreement_consumption" ADD CONSTRAINT "agreement_consumption_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "agreement_consumption" ADD CONSTRAINT "agreement_consumption_frameAgreementId_fkey" FOREIGN KEY ("frameAgreementId") REFERENCES "frame_agreement"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "account" ADD CONSTRAINT "account_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal" ADD CONSTRAINT "journal_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_entry" ADD CONSTRAINT "journal_entry_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_entry" ADD CONSTRAINT "journal_entry_journalId_fkey" FOREIGN KEY ("journalId") REFERENCES "journal"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_entry" ADD CONSTRAINT "journal_entry_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_line" ADD CONSTRAINT "journal_line_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_line" ADD CONSTRAINT "journal_line_journalEntryId_fkey" FOREIGN KEY ("journalEntryId") REFERENCES "journal_entry"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "journal_line" ADD CONSTRAINT "journal_line_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_managerSignedBy_fkey" FOREIGN KEY ("managerSignedBy") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_requesterSignedBy_fkey" FOREIGN KEY ("requesterSignedBy") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "purchase_order" ADD CONSTRAINT "purchase_order_paidBy_fkey" FOREIGN KEY ("paidBy") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_order" ADD CONSTRAINT "sale_order_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_order" ADD CONSTRAINT "sale_order_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sale_order" ADD CONSTRAINT "sale_order_tenantCustomerId_fkey" FOREIGN KEY ("tenantCustomerId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_saleOrderId_fkey" FOREIGN KEY ("saleOrderId") REFERENCES "sale_order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "invoice" ADD CONSTRAINT "invoice_tenantCustomerId_fkey" FOREIGN KEY ("tenantCustomerId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill" ADD CONSTRAINT "bill_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill" ADD CONSTRAINT "bill_purchaseOrderId_fkey" FOREIGN KEY ("purchaseOrderId") REFERENCES "purchase_order"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "bill" ADD CONSTRAINT "bill_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment" ADD CONSTRAINT "payment_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment" ADD CONSTRAINT "payment_relatedInvoiceId_fkey" FOREIGN KEY ("relatedInvoiceId") REFERENCES "invoice"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment" ADD CONSTRAINT "payment_relatedBillId_fkey" FOREIGN KEY ("relatedBillId") REFERENCES "bill"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_po_cost_lock" ADD CONSTRAINT "case_po_cost_lock_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_po_cost_lock" ADD CONSTRAINT "case_po_cost_lock_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_po_cost_lock" ADD CONSTRAINT "case_po_cost_lock_poId_fkey" FOREIGN KEY ("poId") REFERENCES "purchase_order"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "case_po_cost_lock" ADD CONSTRAINT "case_po_cost_lock_sourceInvoiceId_fkey" FOREIGN KEY ("sourceInvoiceId") REFERENCES "invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_profit_share_config" ADD CONSTRAINT "vendor_profit_share_config_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "vendor_profit_share_config" ADD CONSTRAINT "vendor_profit_share_config_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "tenant_customer"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_loan" ADD CONSTRAINT "staff_loan_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_loan" ADD CONSTRAINT "staff_loan_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_loan_amortization_line" ADD CONSTRAINT "staff_loan_amortization_line_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_loan_amortization_line" ADD CONSTRAINT "staff_loan_amortization_line_staffLoanId_fkey" FOREIGN KEY ("staffLoanId") REFERENCES "staff_loan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_advance" ADD CONSTRAINT "cash_advance_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "cash_advance" ADD CONSTRAINT "cash_advance_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "soe_retirement" ADD CONSTRAINT "soe_retirement_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "soe_retirement" ADD CONSTRAINT "soe_retirement_cashAdvanceId_fkey" FOREIGN KEY ("cashAdvanceId") REFERENCES "cash_advance"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "soe_retirement" ADD CONSTRAINT "soe_retirement_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_schedule" ADD CONSTRAINT "payment_schedule_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "payment_schedule_invoice" ADD CONSTRAINT "payment_schedule_invoice_paymentScheduleId_fkey" FOREIGN KEY ("paymentScheduleId") REFERENCES "payment_schedule"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fx_rate_policy" ADD CONSTRAINT "fx_rate_policy_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset" ADD CONSTRAINT "fleet_asset_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset" ADD CONSTRAINT "fleet_asset_currentDriverId_fkey" FOREIGN KEY ("currentDriverId") REFERENCES "app_user"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_fuel_log" ADD CONSTRAINT "fleet_asset_fuel_log_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_fuel_log" ADD CONSTRAINT "fleet_asset_fuel_log_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "fleet_asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_service_log" ADD CONSTRAINT "fleet_asset_service_log_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_service_log" ADD CONSTRAINT "fleet_asset_service_log_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "fleet_asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_service_log" ADD CONSTRAINT "fleet_asset_service_log_vendorId_fkey" FOREIGN KEY ("vendorId") REFERENCES "tenant_customer"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_expense_log" ADD CONSTRAINT "fleet_asset_expense_log_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_expense_log" ADD CONSTRAINT "fleet_asset_expense_log_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "fleet_asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_driver_history" ADD CONSTRAINT "fleet_asset_driver_history_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_driver_history" ADD CONSTRAINT "fleet_asset_driver_history_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "fleet_asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_driver_history" ADD CONSTRAINT "fleet_asset_driver_history_driverId_fkey" FOREIGN KEY ("driverId") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_budget" ADD CONSTRAINT "fleet_asset_budget_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_asset_budget" ADD CONSTRAINT "fleet_asset_budget_assetId_fkey" FOREIGN KEY ("assetId") REFERENCES "fleet_asset"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "fleet_accounting_config" ADD CONSTRAINT "fleet_accounting_config_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_folder" ADD CONSTRAINT "document_folder_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_folder" ADD CONSTRAINT "document_folder_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_folder" ADD CONSTRAINT "document_folder_parentFolderId_fkey" FOREIGN KEY ("parentFolderId") REFERENCES "document_folder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_folderId_fkey" FOREIGN KEY ("folderId") REFERENCES "document_folder"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document" ADD CONSTRAINT "document_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "generated_document" ADD CONSTRAINT "generated_document_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "generated_document" ADD CONSTRAINT "generated_document_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "notification_log" ADD CONSTRAINT "notification_log_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "sharepoint_export_config" ADD CONSTRAINT "sharepoint_export_config_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_export_log" ADD CONSTRAINT "document_export_log_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_export_log" ADD CONSTRAINT "document_export_log_userId_fkey" FOREIGN KEY ("userId") REFERENCES "app_user"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "document_export_log" ADD CONSTRAINT "document_export_log_caseFileId_fkey" FOREIGN KEY ("caseFileId") REFERENCES "case_file"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_subscription" ADD CONSTRAINT "tenant_subscription_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tenant_subscription" ADD CONSTRAINT "tenant_subscription_planId_fkey" FOREIGN KEY ("planId") REFERENCES "plan"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usage_event" ADD CONSTRAINT "usage_event_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "usage_period_aggregate" ADD CONSTRAINT "usage_period_aggregate_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "platform_invoice" ADD CONSTRAINT "platform_invoice_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_attempt" ADD CONSTRAINT "collection_attempt_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "collection_attempt" ADD CONSTRAINT "collection_attempt_platformInvoiceId_fkey" FOREIGN KEY ("platformInvoiceId") REFERENCES "platform_invoice"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

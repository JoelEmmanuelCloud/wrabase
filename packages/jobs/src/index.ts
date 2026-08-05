export const DOCUMENT_GENERATION_QUEUE = "document-generation";

export type GeneratedDocumentJobType = "waybill" | "work_instruction" | "po_bill" | "gate_pass" | "approval_print";

export interface DocumentGenerationJobData {
  tenantId: string;
  caseFileId: string;
  type: GeneratedDocumentJobType;
  requestedBy: string;
  workInstructionId?: string;
  purchaseOrderId?: string;
}

export interface DocumentGenerationJobResult {
  generatedDocumentId: string;
  tenantId: string;
  caseFileId: string;
  type: GeneratedDocumentJobType;
}

export const RECURRENCE_COMPLIANCE_QUEUE = "recurrence-compliance";

export interface RecurrenceComplianceJobResult {
  missed: Array<{ tenantId: string; folderId: string; caseFileId: string | null; requesterUserId: string | null }>;
}

export const SLA_ALERT_QUEUE = "sla-alert-scan";

export interface SlaAlertJobResult {
  alerts: Array<{ tenantId: string; caseFileId: string; code: string; requesterUserId: string }>;
}

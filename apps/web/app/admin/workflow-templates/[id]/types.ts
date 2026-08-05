export interface ApproverForm {
  dbId?: string;
  resolutionType: "department_manager" | "administrative_supervisor" | "named_user";
  userId?: string;
}

export interface DocumentRequirementForm {
  dbId?: string;
  name: string;
  required: boolean;
}

export interface InvoiceRequirementForm {
  dbId?: string;
  description: string;
}

export interface SubStageForm {
  dbId?: string;
  name: string;
  sequence: number;
  approvers: ApproverForm[];
}

export interface StageForm {
  dbId?: string;
  sequence: number;
  stageType: "normal" | "invoice_check" | "validate_invoice" | "file_check" | "file_closure" | "closed";
  slaDays: number;
  yesSkipsStageId?: string;
  noSkipsStageId?: string;
  requirePoConfirmation: boolean;
  requireSoConfirmation: boolean;
  requireBillPayment: boolean;
  requireWaybillDetail: boolean;
  budgetFreezeOnEntry: boolean;
  approvers: ApproverForm[];
  documentRequirements: DocumentRequirementForm[];
  invoiceRequirements: InvoiceRequirementForm[];
  subStages: SubStageForm[];
}

export interface TemplateFormValues {
  name: string;
  active: boolean;
  departmentId?: string;
  stages: StageForm[];
}

interface RawApprover {
  id: string;
  resolutionType: ApproverForm["resolutionType"];
  userId: string | null;
}

interface RawDocumentRequirement {
  id: string;
  name: string;
  required: boolean;
}

interface RawInvoiceRequirement {
  id: string;
  description: string;
}

interface RawSubStage {
  id: string;
  name: string;
  sequence: number;
  approvers: RawApprover[];
}

interface RawStage {
  id: string;
  sequence: number;
  stageType: StageForm["stageType"];
  slaDays: number;
  branchCondition: { yesSkipsStageId?: string; noSkipsStageId?: string } | null;
  gates: Partial<Record<
    "requirePoConfirmation" | "requireSoConfirmation" | "requireBillPayment" | "requireWaybillDetail" | "budgetFreezeOnEntry",
    boolean
  >> | null;
  StageApprover: RawApprover[];
  StageDocumentRequirement: RawDocumentRequirement[];
  StageInvoiceRequirement: RawInvoiceRequirement[];
  SubStage: RawSubStage[];
}

export interface RawTemplate {
  id: string;
  name: string;
  active: boolean;
  departmentId: string | null;
  businessLine: string;
  memoType: string;
  Stage: RawStage[];
}

export function toFormValues(template: RawTemplate): TemplateFormValues {
  return {
    name: template.name,
    active: template.active,
    departmentId: template.departmentId ?? undefined,
    stages: [...template.Stage]
      .sort((a, b) => a.sequence - b.sequence)
      .map((stage) => ({
        dbId: stage.id,
        sequence: stage.sequence,
        stageType: stage.stageType,
        slaDays: stage.slaDays,
        yesSkipsStageId: stage.branchCondition?.yesSkipsStageId,
        noSkipsStageId: stage.branchCondition?.noSkipsStageId,
        requirePoConfirmation: stage.gates?.requirePoConfirmation ?? false,
        requireSoConfirmation: stage.gates?.requireSoConfirmation ?? false,
        requireBillPayment: stage.gates?.requireBillPayment ?? false,
        requireWaybillDetail: stage.gates?.requireWaybillDetail ?? false,
        budgetFreezeOnEntry: stage.gates?.budgetFreezeOnEntry ?? false,
        approvers: stage.StageApprover.map((a) => ({ dbId: a.id, resolutionType: a.resolutionType, userId: a.userId ?? undefined })),
        documentRequirements: stage.StageDocumentRequirement.map((r) => ({ dbId: r.id, name: r.name, required: r.required })),
        invoiceRequirements: stage.StageInvoiceRequirement.map((r) => ({ dbId: r.id, description: r.description })),
        subStages: [...stage.SubStage]
          .sort((a, b) => a.sequence - b.sequence)
          .map((sub) => ({
            dbId: sub.id,
            name: sub.name,
            sequence: sub.sequence,
            approvers: sub.approvers.map((a) => ({ dbId: a.id, resolutionType: a.resolutionType, userId: a.userId ?? undefined })),
          })),
      })),
  };
}

export function toUpdatePayload(values: TemplateFormValues) {
  return {
    name: values.name,
    active: values.active,
    departmentId: values.departmentId,
    stages: values.stages.map((stage) => ({
      id: stage.dbId,
      sequence: stage.sequence,
      stageType: stage.stageType,
      slaDays: stage.slaDays,
      branchCondition:
        stage.yesSkipsStageId || stage.noSkipsStageId
          ? { yesSkipsStageId: stage.yesSkipsStageId, noSkipsStageId: stage.noSkipsStageId }
          : undefined,
      gates: {
        requirePoConfirmation: stage.requirePoConfirmation,
        requireSoConfirmation: stage.requireSoConfirmation,
        requireBillPayment: stage.requireBillPayment,
        requireWaybillDetail: stage.requireWaybillDetail,
        budgetFreezeOnEntry: stage.budgetFreezeOnEntry,
      },
      approvers: stage.approvers.map((a) => ({ id: a.dbId, resolutionType: a.resolutionType, userId: a.userId })),
      documentRequirements: stage.documentRequirements.map((r) => ({ id: r.dbId, name: r.name, required: r.required })),
      invoiceRequirements: stage.invoiceRequirements.map((r) => ({ id: r.dbId, description: r.description })),
      subStages: stage.subStages.map((sub) => ({
        id: sub.dbId,
        name: sub.name,
        sequence: sub.sequence,
        approvers: sub.approvers.map((a) => ({ id: a.dbId, resolutionType: a.resolutionType, userId: a.userId })),
      })),
    })),
  };
}

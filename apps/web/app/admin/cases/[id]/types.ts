export interface NamedRef {
  id: string;
  name: string;
}

export interface UserRef {
  id: string;
  name: string;
  email?: string;
}

export interface StageRef {
  id: string;
  sequence: number;
  stageType: string;
  slaDays: number;
  branchCondition: unknown;
  gates: unknown;
}

export interface CaseDetail {
  id: string;
  code: string;
  businessLine: string;
  memoType: string;
  state: "draft" | "in_progress" | "closed";
  budgetFrozen: boolean;
  budgetUnfreezeReason: string | null;
  crmLeadRef: string | null;
  projectRef: string | null;
  customerCode: string | null;
  customerReference: string | null;
  customerProject: string | null;
  internalReference: string | null;
  blNumber: string | null;
  managerSignedBy: string | null;
  managerSignedOn: string | null;
  requesterSignedBy: string | null;
  requesterSignedOn: string | null;
  readyForPayment: boolean;
  isMarkedPaid: boolean;
  requesterUserId: string | null;
  portalRequesterId: string | null;
  originatedByPortal: boolean;
  createdAt: string;
  template: NamedRef;
  currentStage: StageRef | null;
  requesterUser: UserRef | null;
  department: NamedRef | null;
  branch: NamedRef | null;
  tenantCustomer: NamedRef | null;
  parentCase: { id: string; code: string } | null;
  childCases: { id: string; code: string; state: string }[];
  followers: { id: string; user: UserRef }[];
  requestLines: { id: string; description: string; qtyRequested: string; qtyUsed: string; retired: boolean }[];
  consignmentDetails: { id: string; businessLine: string; detail: Record<string, unknown> }[];
  attachments: { id: string; fileName: string; uploadedAt: string; uploadedByUser: UserRef }[];
  workInstructions: {
    id: string;
    description: string;
    workOrderCode: string | null;
    totalWorkPrice: string;
    lines: {
      id: string;
      item: string;
      workPrice: string;
      sequence: number;
      referenceAgreement: string | null;
      poOrQuoteNumber: string | null;
    }[];
  }[];
  stageInstances: {
    id: string;
    enteredAt: string;
    exitedAt: string | null;
    outcome: string | null;
    comment: string | null;
    stage: { sequence: number; stageType: string };
    actingUser: UserRef | null;
  }[];
  routingEvents: {
    id: string;
    type: string;
    reason: string | null;
    createdAt: string;
    actorUser: UserRef;
    targetUser: UserRef | null;
    targetStage: { sequence: number; stageType: string } | null;
  }[];
  purchaseOrders: { id: string; amount: string; currency: string; state: string }[];
  saleOrders: { id: string; amount: string; currency: string; state: string }[];
  invoices: { id: string; amount: string; currency: string; state: string }[];
}

export interface TemplateStages {
  Stage: StageRef[];
}

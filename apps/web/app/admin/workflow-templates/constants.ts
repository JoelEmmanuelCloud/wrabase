export const STAGE_TYPES = ["normal", "invoice_check", "validate_invoice", "file_check", "file_closure", "closed"] as const;
export const APPROVER_RESOLUTION_TYPES = ["department_manager", "administrative_supervisor", "named_user"] as const;

export const GATE_FIELDS = [
  { key: "requirePoConfirmation", label: "Require PO confirmation" },
  { key: "requireSoConfirmation", label: "Require SO confirmation" },
  { key: "requireBillPayment", label: "Require bill payment" },
  { key: "requireWaybillDetail", label: "Require waybill" },
  { key: "budgetFreezeOnEntry", label: "Freeze budget on entry" },
] as const;

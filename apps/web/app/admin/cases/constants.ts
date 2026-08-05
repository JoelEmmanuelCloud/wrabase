export const BUSINESS_LINES = ["transport", "warehouse", "procurement", "agency", "cfwd", "travel", "internal_request"] as const;

export const MEMO_TYPES = [
  "leave",
  "cash_advance",
  "soe",
  "staff_loan",
  "payment",
  "internal_memo",
  "employee_update",
  "material_request",
  "procurement_request",
  "vehicle_request",
  "server_access",
  "recruitment_request",
] as const;

export const CASE_STATES = ["draft", "in_progress", "closed"] as const;

export const EXPENSE_MEMO_TYPES: readonly string[] = ["cash_advance", "soe", "staff_loan", "payment"];

export const STATE_TONE: Record<string, "neutral" | "success" | "warning" | "danger"> = {
  draft: "neutral",
  in_progress: "warning",
  closed: "success",
};

export const SLA_TONE: Record<string, "neutral" | "success" | "warning" | "danger"> = {
  green: "success",
  yellow: "warning",
  red: "danger",
};

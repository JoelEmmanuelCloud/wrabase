export enum BusinessLineDto {
  transport = "transport",
  warehouse = "warehouse",
  procurement = "procurement",
  agency = "agency",
  cfwd = "cfwd",
  travel = "travel",
  internal_request = "internal_request",
}

export enum MemoTypeDto {
  leave = "leave",
  cash_advance = "cash_advance",
  soe = "soe",
  staff_loan = "staff_loan",
  payment = "payment",
  internal_memo = "internal_memo",
  employee_update = "employee_update",
  material_request = "material_request",
  procurement_request = "procurement_request",
  vehicle_request = "vehicle_request",
  server_access = "server_access",
  recruitment_request = "recruitment_request",
}

export enum StageTypeDto {
  normal = "normal",
  invoice_check = "invoice_check",
  validate_invoice = "validate_invoice",
  file_check = "file_check",
  file_closure = "file_closure",
  closed = "closed",
}

export enum ApproverResolutionTypeDto {
  department_manager = "department_manager",
  administrative_supervisor = "administrative_supervisor",
  named_user = "named_user",
}

export const EXPENSE_MEMO_TYPES: readonly string[] = [
  MemoTypeDto.cash_advance,
  MemoTypeDto.soe,
  MemoTypeDto.staff_loan,
  MemoTypeDto.payment,
];

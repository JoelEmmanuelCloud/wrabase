export const DOCUMENT_STATE_TONE: Record<string, "neutral" | "success" | "warning" | "danger"> = {
  draft: "neutral",
  confirmed: "warning",
  posted: "warning",
  paid: "success",
  cancelled: "danger",
  active: "success",
  closed: "neutral",
  exported: "warning",
  completed: "success",
};

export function formatCurrency(amount: string | number, currency: string) {
  return new Intl.NumberFormat("en-US", { style: "currency", currency, maximumFractionDigits: 2 }).format(Number(amount));
}

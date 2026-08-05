export const ASSET_TYPES = ["truck", "trailer", "pickup", "generator", "forklift", "other"] as const;
export const FUEL_TYPES = ["petrol", "diesel", "electric", "hybrid", "none"] as const;
export const OWNERSHIP_STATUSES = ["owned", "rented", "sold"] as const;
export const ASSET_STATUSES = ["available", "booked", "under_repair", "sold"] as const;
export const SERVICE_TYPES = ["planned", "unplanned"] as const;
export const EXPENSE_TYPES = ["toll", "parking", "fine", "driver_fee", "accident", "other"] as const;

export const ASSET_STATUS_TONE: Record<string, "neutral" | "success" | "warning" | "danger"> = {
  available: "success",
  booked: "warning",
  under_repair: "danger",
  sold: "neutral",
};

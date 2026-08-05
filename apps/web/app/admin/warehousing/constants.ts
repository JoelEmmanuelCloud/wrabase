export const ZONE_TYPES = ["main", "bonded", "covered_stacking", "open_stacking"] as const;

export const PICKING_STATE_TONE: Record<string, "neutral" | "success" | "warning" | "danger"> = {
  draft: "neutral",
  arrived: "warning",
  allocated: "warning",
  done: "success",
  awaiting_dispatch: "warning",
  dispatch: "success",
  cancelled: "danger",
};

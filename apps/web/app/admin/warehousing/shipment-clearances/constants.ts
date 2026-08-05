export const MODES_OF_TRANSPORT = ["sea", "air", "road", "rail"] as const;

export const CLEARANCE_STAGES = ["afs_received", "pre_release", "idec_issued", "examination", "delivered"] as const;

export const CLEARANCE_STAGE_LABEL: Record<(typeof CLEARANCE_STAGES)[number], string> = {
  afs_received: "AFS received",
  pre_release: "Pre-release",
  idec_issued: "IDEC issued",
  examination: "Examination",
  delivered: "Delivered",
};

export const CLEARANCE_STAGE_TONE: Record<(typeof CLEARANCE_STAGES)[number], "neutral" | "success" | "warning" | "danger"> = {
  afs_received: "neutral",
  pre_release: "warning",
  idec_issued: "warning",
  examination: "warning",
  delivered: "success",
};

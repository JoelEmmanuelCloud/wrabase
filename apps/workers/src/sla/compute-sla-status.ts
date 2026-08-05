export function computeSlaStatus(
  stage: { slaDays: number } | null,
  currentInstance: { enteredAt: Date } | null,
): "green" | "yellow" | "red" | null {
  if (!stage || !currentInstance) {
    return null;
  }
  const windowMs = stage.slaDays * 24 * 60 * 60 * 1000;
  const elapsedMs = Date.now() - currentInstance.enteredAt.getTime();
  if (elapsedMs > windowMs) {
    return "red";
  }
  if (elapsedMs > windowMs * 0.8) {
    return "yellow";
  }
  return "green";
}

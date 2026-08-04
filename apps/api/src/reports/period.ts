export function periodRange(year: number, month?: number): { from: Date; to: Date } {
  const from = month ? new Date(Date.UTC(year, month - 1, 1)) : new Date(Date.UTC(year, 0, 1));
  const to = month ? new Date(Date.UTC(year, month, 1)) : new Date(Date.UTC(year + 1, 0, 1));
  return { from, to };
}

export interface Trend {
  value: number;
  previousValue: number;
  change: number;
  changePct: number;
  direction: "up" | "down" | "flat";
}

export function trend(current: number, previous: number): Trend {
  const change = current - previous;
  const changePct = previous !== 0 ? (change / Math.abs(previous)) * 100 : current !== 0 ? 100 : 0;
  return {
    value: current,
    previousValue: previous,
    change,
    changePct,
    direction: change > 0 ? "up" : change < 0 ? "down" : "flat",
  };
}

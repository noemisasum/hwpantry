// One-off early close requested on 22 December 2026. All boundaries are HKT.
export const DECEMBER_EARLY_CLOSE = Date.parse("2026-12-22T00:00:00+08:00");
const JANUARY_END = Date.parse("2027-02-01T00:00:00+08:00");

export function orderCycle(now = new Date()) {
  const ms = now.getTime();
  if (ms >= DECEMBER_EARLY_CLOSE && ms < JANUARY_END) {
    return { start: DECEMBER_EARLY_CLOSE, end: JANUARY_END, month: "2027-01" };
  }
  const hkt = new Date(ms + 8 * 60 * 60 * 1000);
  const y = hkt.getUTCFullYear();
  const m = hkt.getUTCMonth();
  return {
    start: Date.UTC(y, m, 1, -8),
    end: y === 2026 && m === 11 ? DECEMBER_EARLY_CLOSE : Date.UTC(y, m + 1, 1, -8),
    month: `${y}-${String(m + 1).padStart(2, "0")}`,
  };
}

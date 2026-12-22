import assert from "node:assert/strict";
import test from "node:test";
import { orderCycle } from "../app/lib/order-cycle.ts";

const cases = [
  ["2026-12-21T23:59:59.999+08:00", "2026-12"],
  ["2026-12-22T00:00:00+08:00", "2027-01"],
  ["2026-12-31T23:59:59.999+08:00", "2027-01"],
  ["2027-01-01T00:00:00+08:00", "2027-01"],
  ["2027-01-31T23:59:59.999+08:00", "2027-01"],
  ["2027-02-01T00:00:00+08:00", "2027-02"],
  ["2027-12-22T00:00:00+08:00", "2027-12"],
];
for (const [timestamp, month] of cases) {
  test(`${timestamp} belongs to ${month}`, () => {
    const now = new Date(timestamp);
    const cycle = orderCycle(now);
    assert.equal(cycle.month, month);
    assert.ok(now.getTime() >= cycle.start && now.getTime() < cycle.end);
  });
}
test("January includes late December, without overlap with December", () => {
  const december = orderCycle(new Date("2026-12-21T12:00:00+08:00"));
  const january = orderCycle(new Date("2027-01-15T12:00:00+08:00"));
  assert.equal(december.end, january.start);
  assert.equal(january.start, Date.parse("2026-12-22T00:00:00+08:00"));
  assert.equal(january.end, Date.parse("2027-02-01T00:00:00+08:00"));
});

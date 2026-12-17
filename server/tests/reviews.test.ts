import { it, expect } from "vitest";
import { current, present, facts, date } from "../src/domain/reviews.js";
import { fields, month } from "../src/validation/reviews.js";
const input = {
  quality: 1,
  attendance: 5,
  teamwork: 4,
  comment: " Met targets ",
};
const row = present({ ...input, id: "1", reviewMonth: date("2025-04") });
it("validates independent scores and trims comments", () => {
  expect(fields.parse(input).comment).toBe("Met targets");
  for (const quality of [0, 6, 3.2, "3"])
    expect(fields.safeParse({ ...input, quality }).success).toBe(false);
  for (const comment of ["   ", "x".repeat(2001)])
    expect(fields.safeParse({ ...input, comment }).success).toBe(false);
});
it("uses Kolkata boundaries and rejects invalid months", () => {
  expect(current(new Date("2025-02-28T18:30Z"))).toBe("2025-03");
  for (const s of ["2025-00", "2024-13", "2024-2", "0000-01", "9999-02"])
    expect(month.safeParse(s).success).toBe(false);
});
it("preserves precision and gaps", () => {
  expect(row.average).toBe(10 / 3);
  expect(
    facts([row, { ...row, month: "2025-01", average: 3 }])[1],
  ).toMatchObject({ missing: 2, change: 10 / 3 - 3 });
  expect(facts([row])[0].change).toBeNull();
});

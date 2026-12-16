import { z } from "zod";
export class Problem extends Error {
  constructor(
    public status: number,
    message: string,
  ) {
    super(message);
  }
}
export function current(now = new Date()) {
  const p = new Intl.DateTimeFormat("en-CA", {
    year: "numeric",
    month: "2-digit",
    timeZone: "Asia/Kolkata",
  }).formatToParts(now);
  return (
    p.find((x) => x.type === "year")!.value +
    "-" +
    p.find((x) => x.type === "month")!.value
  );
}
export const date = (month: string) => new Date(month + "-01T00:00:00Z");
export const month = z
  .string()
  .regex(/^(?!0000)\d{4}-(0[1-9]|1[0-2])$/)
  .refine((x) => x <= current());
const rating = z.number().int().min(1).max(5);
export const fields = z.strictObject({
  quality: rating,
  attendance: rating,
  teamwork: rating,
  comment: z
    .string()
    .trim()
    .min(1)
    .max(2000)
    .refine((s) => !s.includes("\0")),
});
export const create = fields.extend({ employeeId: z.uuid(), month });
export type Input = z.infer<typeof fields>;
export function present({
  reviewMonth,
  ...row
}: Input & { id: string; reviewMonth: Date }) {
  return {
    ...row,
    month: reviewMonth.toISOString().slice(0, 7),
    average: (row.quality + row.attendance + row.teamwork) / 3,
  };
}
export type Entry = ReturnType<typeof present>;
export function facts(rows: Entry[]) {
  const sequence = rows.slice().reverse();
  return sequence.map(({ month, average }, i) => {
    const last = sequence[i - 1];
    const index = (m: string) => +m.slice(0, 4) * 12 + Number(m.slice(5));
    return {
      month,
      average,
      previous: last?.month,
      change: last ? average - last.average : null,
      missing: last ? index(month) - index(last.month) - 1 : 0,
    };
  });
}

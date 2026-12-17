import type { Input } from "../validation/reviews.js";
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

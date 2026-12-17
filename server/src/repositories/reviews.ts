import { db } from "../db/prisma.js";
import { user } from "./users.js";
import { date, present } from "../domain/reviews.js";
import { Problem } from "../domain/Problem.js";
import type { Input } from "../validation/reviews.js";
const detail = {
  id: true,
  reviewMonth: true,
  quality: true,
  attendance: true,
  teamwork: true,
  comment: true,
} as const;
export async function roster(managerId: string, month: string) {
  const employees = (
    await db.user.findMany({
      where: { role: "EMPLOYEE" },
      orderBy: { displayName: "asc" },
      select: {
        id: true,
        displayName: true,
        received: {
          where: { managerId, reviewMonth: date(month) },
          select: detail,
        },
      },
    })
  ).map(({ received, ...person }) => ({
    ...person,
    review: received[0] ? present(received[0]) : null,
  }));
  const completed = employees.filter((e) => e.review).length;
  return {
    employees,
    total: employees.length,
    completed,
    pending: employees.length - completed,
  };
}
export async function add(
  managerId: string,
  {
    employeeId,
    month,
    ...values
  }: Input & { employeeId: string; month: string },
) {
  if ((await user(employeeId))?.role !== "EMPLOYEE")
    throw new Problem(404, "Employee unavailable.");
  return present(
    await db.review.create({
      data: { ...values, employeeId, managerId, reviewMonth: date(month) },
      select: detail,
    }),
  );
}
export async function edit(managerId: string, id: string, data: Input) {
  return present(
    await db.review.update({ where: { id, managerId }, data, select: detail }),
  );
}
export async function history(
  employeeId: string,
  month?: string,
  take?: number,
) {
  return (
    await db.review.findMany({
      where: { employeeId, reviewMonth: month ? date(month) : undefined },
      take,
      orderBy: { reviewMonth: "desc" },
      select: detail,
    })
  ).map(present);
}

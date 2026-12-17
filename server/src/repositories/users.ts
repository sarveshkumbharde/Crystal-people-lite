import { db } from "../db/prisma.js";
const identity = { id: true, displayName: true, role: true } as const;
export const people = () =>
  db.user.findMany({ select: identity, orderBy: { displayName: "asc" } });
export const user = (id: string) =>
  db.user.findUnique({ where: { id }, select: identity });

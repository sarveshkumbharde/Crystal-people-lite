import { randomUUID } from "node:crypto";
import type { RequestHandler, Response } from "express";
import { z } from "zod";
import { user } from "../repositories/users.js";
import { Problem } from "../domain/Problem.js";
const lifetime = 4 * 3600000;
export const cookie = {
  httpOnly: true,
  secure: process.env.NODE_ENV === "production",
  sameSite: "lax" as const,
  path: "/",
};
export function issue(res: Response, id: string) {
  res.cookie("session", [id, Date.now() + lifetime, randomUUID()].join("."), {
    ...cookie,
    signed: true,
    maxAge: lifetime,
  });
}
export function requireUser(role?: "MANAGER" | "EMPLOYEE"): RequestHandler {
  return async (req, res, next) => {
    const [id, expires, key] = String(req.signedCookies.session).split(".");
    const actor =
      z.uuid().safeParse(id).success && +expires > Date.now()
        ? await user(id)
        : null;
    if (!actor) throw new Problem(401, "Please sign in again.");
    if (role && actor.role !== role)
      throw new Problem(403, "This account cannot perform that action.");
    res.locals.actor = actor;
    res.locals.key = key;
    next();
  };
}

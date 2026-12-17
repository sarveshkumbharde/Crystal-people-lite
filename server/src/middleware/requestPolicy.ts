import type { RequestHandler } from "express";
import { z } from "zod";
import { Problem } from "../domain/Problem.js";
export function requestPolicy(origin: string): RequestHandler {
  const empty = z.strictObject({});
  return (req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (!["GET", "HEAD"].includes(req.method) && req.get("origin") !== origin)
      throw new Problem(403, "Origin not allowed.");
    if (!["/manager/employees", "/me/reviews"].includes(req.path))
      empty.parse(req.query);
    if (["GET", "HEAD", "DELETE"].includes(req.method))
      empty.parse(req.body ?? {});
    next();
  };
}

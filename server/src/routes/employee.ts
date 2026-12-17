import { Router } from "express";
import { z } from "zod";
import { month } from "../validation/reviews.js";
import { facts } from "../domain/reviews.js";
import { history } from "../repositories/reviews.js";
import type { Assistant } from "../services/gemini.js";
export function employeeRoutes(ai: Assistant) {
  const api = Router();
  api.get("/reviews", async (req, res) => {
    const { month: m } = z
      .strictObject({ month: month.optional() })
      .parse(req.query);
    const rows = await history(res.locals.actor.id, m);
    res.json({ rows, metrics: facts(rows.slice(0, 6)) });
  });
  api.post("/insights", async (req, res) => {
    z.strictObject({}).parse(req.body ?? {});
    const id = res.locals.actor.id;
    res.json(
      await ai.coach(res.locals.key, id, await history(id, undefined, 6)),
    );
  });

  return api;
}

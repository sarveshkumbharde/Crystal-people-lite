import { Router } from "express";
import { z } from "zod";
import { people, user } from "../repositories/users.js";
import { issue, requireUser, cookie } from "../middleware/session.js";
import { Problem } from "../domain/Problem.js";
import { current } from "../domain/reviews.js";
export const sessionRoutes = Router();
sessionRoutes.get("/demo-users", async (_, res) => {
  res.json(await people());
});
sessionRoutes.post("/session", async (req, res) => {
  const { id } = z.strictObject({ id: z.uuid() }).parse(req.body);
  const actor = await user(id);
  if (!actor) throw new Problem(404, "Account unavailable.");
  issue(res, id);
  res.json({ ...actor, current: current() });
});
sessionRoutes.get("/session", requireUser(), (_, res) => {
  res.json({ ...res.locals.actor, current: current() });
});
sessionRoutes.delete("/session", (_, res) => {
  res.clearCookie("session", cookie).json({ ok: true });
});

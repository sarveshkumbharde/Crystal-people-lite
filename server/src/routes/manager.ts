import { Router } from "express";
import { z } from "zod";
import { month, create, fields } from "../validation/reviews.js";
import { roster, add, edit } from "../repositories/reviews.js";
import type { Assistant } from "../services/gemini.js";
export function managerRoutes(ai: Assistant) {
  const api = Router();
  api.get("/employees", async (req, res) => {
    res.json(
      await roster(
        res.locals.actor.id,
        z.strictObject({ month }).parse(req.query).month,
      ),
    );
  });
  api.post("/reviews", async (req, res) => {
    res
      .status(201)
      .json(await add(res.locals.actor.id, create.parse(req.body)));
  });
  api.patch("/reviews/:id", async (req, res) => {
    res.json(
      await edit(
        res.locals.actor.id,
        z.uuid().parse(req.params.id),
        fields.parse(req.body),
      ),
    );
  });
  api.post("/feedback-draft", async (req, res) => {
    res.json(await ai.draft(res.locals.key, fields.parse(req.body)));
  });

  return api;
}

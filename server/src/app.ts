import express, { type ErrorRequestHandler } from "express";
import cookies from "cookie-parser";
import { resolve } from "node:path";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { settings } from "./env.js";
import { month, create, current, fields, Problem, facts } from "./domain.js";
import { roster, add, edit, history, people, user } from "./db.js";
import { issue, requireUser, cookie } from "./session.js";
import { assistant } from "./ai.js";
export function application() {
  const config = settings();
  const ai = assistant(config);
  const app = express();
  const api = express.Router();
  app.disable("x-powered-by");
  app.use("/api", api);
  api.use(cookies(config.SESSION_SECRET), express.json({ limit: "20kb" }));
  const empty = z.strictObject({});
  api.use((req, res, next) => {
    res.set("Cache-Control", "no-store");
    if (
      !["GET", "HEAD"].includes(req.method) &&
      req.get("origin") !== config.APP_ORIGIN
    )
      throw new Problem(403, "Origin not allowed.");
    if (!["/manager/employees", "/me/reviews"].includes(req.path))
      empty.parse(req.query);
    if (["GET", "HEAD", "DELETE"].includes(req.method))
      empty.parse(req.body ?? {});
    next();
  });
  api.get("/health", (_, res) => {
    res.json({ ok: true });
  });
  api.get("/demo-users", async (_, res) => {
    res.json(await people());
  });
  api.post("/session", async (req, res) => {
    const { id } = z.strictObject({ id: z.uuid() }).parse(req.body);
    const actor = await user(id);
    if (!actor) throw new Problem(404, "Account unavailable.");
    issue(res, id);
    res.json({ ...actor, current: current() });
  });
  api.get("/session", requireUser(), (_, res) => {
    res.json({ ...res.locals.actor, current: current() });
  });
  api.delete("/session", (_, res) => {
    res.clearCookie("session", cookie).json({ ok: true });
  });
  api.use("/manager", requireUser("MANAGER"));
  api.use("/me", requireUser("EMPLOYEE"));
  api.get("/manager/employees", async (req, res) => {
    res.json(
      await roster(
        res.locals.actor.id,
        z.strictObject({ month }).parse(req.query).month,
      ),
    );
  });
  api.post("/manager/reviews", async (req, res) => {
    res
      .status(201)
      .json(await add(res.locals.actor.id, create.parse(req.body)));
  });
  api.patch("/manager/reviews/:id", async (req, res) => {
    res.json(
      await edit(
        res.locals.actor.id,
        z.uuid().parse(req.params.id),
        fields.parse(req.body),
      ),
    );
  });
  api.get("/me/reviews", async (req, res) => {
    const { month: m } = z
      .strictObject({ month: month.optional() })
      .parse(req.query);
    const rows = await history(res.locals.actor.id, m);
    res.json({ rows, metrics: facts(rows.slice(0, 6)) });
  });
  api.post("/manager/feedback-draft", async (req, res) => {
    res.json(await ai.draft(res.locals.key, fields.parse(req.body)));
  });
  api.post("/me/insights", async (req, res) => {
    empty.parse(req.body ?? {});
    const id = res.locals.actor.id;
    res.json(
      await ai.coach(res.locals.key, id, await history(id, undefined, 6)),
    );
  });
  api.use(() => {
    throw new Problem(404, "Unknown API route.");
  });
  const errors: ErrorRequestHandler = (err, _req, res, _next) => {
    void _next;
    let e = new Problem(503, "Service unavailable. Try again shortly.");
    if (err instanceof Problem) e = err;
    else if (
      err instanceof z.ZodError ||
      err.status === 400 ||
      err.status === 413
    )
      e = new Problem(
        400,
        "Check the requested fields, month, ratings (1–5) and comment (1–2,000 characters).",
      );
    else if (err instanceof Prisma.PrismaClientKnownRequestError) {
      if (err.code === "P2002")
        e = new Problem(409, "A review already exists for this month.");
      if (err.code === "P2025") e = new Problem(404, "Review unavailable.");
    }
    res.status(e.status).json({ error: e.message });
  };
  api.use(errors);
  const root = resolve("../client/dist");
  app.use(express.static(root));
  app.get("/{*path}", (_, res) => res.sendFile(resolve(root, "index.html")));
  return app;
}

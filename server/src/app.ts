import express from "express";
import cookies from "cookie-parser";
import { resolve } from "node:path";
import { settings } from "./env.js";
import { assistant } from "./services/gemini.js";
import { Problem } from "./domain/Problem.js";
import { errors } from "./middleware/errors.js";
import { requestPolicy } from "./middleware/requestPolicy.js";
import { requireUser } from "./middleware/session.js";
import { sessionRoutes } from "./routes/session.js";
import { managerRoutes } from "./routes/manager.js";
import { employeeRoutes } from "./routes/employee.js";
export function application() {
  const config = settings();
  const ai = assistant(config);
  const app = express();
  const api = express.Router();
  app.disable("x-powered-by");
  app.use("/api", api);
  api.use(cookies(config.SESSION_SECRET), express.json({ limit: "20kb" }));

  api.use(requestPolicy(config.APP_ORIGIN));
  api.get("/health", (_, res) => {
    res.json({ ok: true });
  });

  api.use(sessionRoutes);
  api.use("/manager", requireUser("MANAGER"), managerRoutes(ai));
  api.use("/me", requireUser("EMPLOYEE"), employeeRoutes(ai));
  api.use(() => {
    throw new Problem(404, "Unknown API route.");
  });

  api.use(errors);
  const root = resolve("../client/dist");
  app.use(express.static(root));
  app.get("/{*path}", (_, res) => res.sendFile(resolve(root, "index.html")));
  return app;
}

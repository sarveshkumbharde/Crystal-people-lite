import type { ErrorRequestHandler } from "express";
import { Prisma } from "@prisma/client";
import { z } from "zod";
import { Problem } from "../domain/Problem.js";
export const errors: ErrorRequestHandler = (err, _req, res, _next) => {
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

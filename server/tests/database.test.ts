import { it, expect } from "vitest";
import request from "supertest";
import { randomUUID } from "node:crypto";
import { current, date } from "../src/domain/reviews.js";
const url = process.env.TEST_DATABASE_URL;
it.skipIf(!url)(
  "isolated PostgreSQL ownership, constraints, create race and edit",
  async () => {
    if (
      !/^postgresql:\/\/[^/]+@(127\.0\.0\.1|localhost):\d+\/crystal_test$/.test(
        url!,
      )
    )
      throw Error("Only local crystal_test accepted");
    const origin = "http://localhost:5173";
    Object.assign(process.env, {
      APP_ORIGIN: origin,
      DATABASE_URL: url,
      SESSION_SECRET: randomUUID(),
      GEMINI_API_KEY: "",
    });
    const { application } = await import("../src/app.js");
    const { db } = await import("../src/db/prisma.js");
    const app = application();
    const agent = request.agent(app);
    const login = (id: string) =>
      agent.post("/api/session").set("Origin", origin).send({ id }).expect(200);
    const manager = await db.user.findUniqueOrThrow({
      where: { login: "manager" },
    });
    const emp = await db.user.create({
      data: { login: randomUUID(), role: "EMPLOYEE", displayName: "Test" },
    });
    const values = {
      quality: 5,
      attendance: 1,
      teamwork: 3,
      comment: "  Testing  ",
    };
    const data = { ...values, employeeId: emp.id, month: current() };
    const post = () =>
      agent.post("/api/manager/reviews").set("Origin", origin).send(data);
    const list = () =>
      agent.get("/api/manager/employees?month=" + current()).expect(200);
    try {
      await post().expect(401);
      await agent.post("/api/session").send({ id: manager.id }).expect(403);
      await login(manager.id);
      await agent.get("/api/me/reviews").expect(403);
      await agent
        .get("/api/missing")
        .expect("Content-Type", /json/)
        .expect(404);
      await agent
        .post("/api/manager/reviews")
        .set("Origin", origin)
        .send({ ...data, managerId: manager.id })
        .expect(400);
      const start = (await list()).body;
      const base = {
        ...values,
        employeeId: emp.id,
        managerId: manager.id,
        reviewMonth: date(current()),
      };
      for (const bad of [
        { quality: 0 },
        { attendance: 6 },
        { teamwork: 0 },
        { comment: " " },
        { reviewMonth: new Date("2025-01-02") },
      ]) {
        await expect(
          db.review.create({ data: { ...base, ...bad } }),
        ).rejects.toThrow();
      }
      const results = await Promise.all([post(), post()]);
      expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
      const row = results.find((r) => r.status === 201)!.body;
      expect(row.comment).toBe("Testing");
      expect((await list()).body.completed).toBe(start.completed + 1);
      const patch = () =>
        agent.patch("/api/manager/reviews/" + row.id).set("Origin", origin);
      await patch().send(data).expect(400);
      await patch()
        .send({ ...values, comment: "Edited" })
        .expect(200);
      expect((await list()).body.pending).toBe(start.pending - 1);
      await login(emp.id);
      await patch().send(values).expect(403);
      await post().expect(403);
      await agent.get("/api/me/reviews?employeeId=" + manager.id).expect(400);
      const history = await agent.get("/api/me/reviews").expect(200);
      expect(history.body.rows).toMatchObject([
        { id: row.id, comment: "Edited" },
      ]);
      await agent.delete("/api/session").set("Origin", origin).expect(200);
      await agent.get("/api/me/reviews").expect(401);
    } finally {
      await db.review.deleteMany({ where: { employeeId: emp.id } });
      await db.user.delete({ where: { id: emp.id } });
      await db.$disconnect();
    }
  },
  30000,
);

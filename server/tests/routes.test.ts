import { randomUUID } from "node:crypto";
import request from "supertest";
import { expect, it, vi } from "vitest";
import { application } from "../src/app.js";
import { history, roster } from "../src/repositories/reviews.js";

const lookupUser = vi.hoisted(() => vi.fn());
vi.mock("../src/repositories/users.js", () => ({
  user: lookupUser,
  people: vi.fn(),
}));
vi.mock("../src/repositories/reviews.js", () => ({
  history: vi.fn(),
  roster: vi.fn(),
  add: vi.fn(),
  edit: vi.fn(),
}));

it("mounts each router behind the correct role and passes the session ID to queries", async () => {
  const origin = "http://localhost:5173";
  vi.stubEnv("APP_ORIGIN", origin);
  vi.stubEnv("SESSION_SECRET", randomUUID());
  vi.stubEnv("GEMINI_API_KEY", "");
  const manager = {
    id: randomUUID(),
    displayName: "Manager",
    role: "MANAGER" as const,
  };
  const employee = {
    id: randomUUID(),
    displayName: "Employee",
    role: "EMPLOYEE" as const,
  };
  lookupUser.mockImplementation(async (id: string) =>
    id === employee.id ? employee : manager,
  );
  vi.mocked(history).mockResolvedValue([]);
  vi.mocked(roster).mockResolvedValue({
    employees: [],
    total: 0,
    completed: 0,
    pending: 0,
  });
  const agent = request.agent(application());
  const login = (id: string) =>
    agent.post("/api/session").set("Origin", origin).send({ id }).expect(200);
  const url = "/api/manager/employees?month=2025-03";
  await agent.get(url).expect(401);
  await login(manager.id);
  await agent.get(url).expect(200);
  expect(roster).toHaveBeenCalledWith(manager.id, "2025-03");
  await agent.get("/api/me/reviews").expect(403);
  await login(employee.id);
  await agent.get(url).expect(403);
  await agent.get("/api/me/reviews").expect(200, { rows: [], metrics: [] });
  expect(history).toHaveBeenCalledWith(employee.id, undefined);
  await agent.get("/api/unknown").expect(404);
});

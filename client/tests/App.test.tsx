// @vitest-environment jsdom
import { fireEvent, render, screen } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { expect, it, vi } from "vitest";
import App from "../src/App";
// Load the chart library before the timed account-switch assertions.
import "../src/pages/EmployeePage";

it("restores the manager, clears the roster on logout and routes the employee to their own page", async () => {
  const manager = {
    id: "m",
    displayName: "Manager",
    role: "MANAGER",
    current: "2026-01",
  };
  const employee = {
    id: "e",
    displayName: "Employee One",
    role: "EMPLOYEE",
    current: "2026-01",
  };
  const row = {
    id: "r",
    month: "2026-01",
    comment: "Clear updates",
    average: 4,
    quality: 5,
    attendance: 4,
    teamwork: 3,
  };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, options: RequestInit) => {
      switch (path) {
        case "/api/session":
          if (options.method === "DELETE") return Response.json({ ok: true });
          return Response.json(options.method === "POST" ? employee : manager);
        case "/api/demo-users":
          return Response.json([manager, employee]);
        case "/api/manager/employees?month=2026-01":
          return Response.json({
            employees: [{ ...employee, review: null }],
            total: 1,
            pending: 1,
            completed: 0,
          });
        case "/api/me/reviews":
          return Response.json({
            rows: [row],
            metrics: [
              { month: row.month, average: 4, change: null, missing: 0 },
            ],
          });
        default:
          throw Error("Unexpected request");
      }
    }),
  );
  render(
    <MemoryRouter initialEntries={["/me"]}>
      <App />
    </MemoryRouter>,
  );
  await screen.findByRole("button", { name: "Review Employee One" });
  fireEvent.click(screen.getByRole("button", { name: "Sign out" }));
  fireEvent.change(await screen.findByLabelText("Employee"), {
    target: { value: "e" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Continue as employee" }));
  await screen.findByText("Clear updates", {}, { timeout: 5000 });
  expect(screen.queryByText("Team reviews")).toBeNull();
  expect(
    screen.queryByRole("button", { name: "Review Employee One" }),
  ).toBeNull();
}, 10000);

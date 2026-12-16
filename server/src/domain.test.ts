import { it, expect, vi } from "vitest";
import { current, fields, month, present, facts, date } from "./domain.js";
import { assistant } from "./ai.js";
const generate = vi.hoisted(() => vi.fn());
vi.mock("@google/genai", () => ({
  GoogleGenAI: class {
    models = { generateContent: generate };
  },
}));
const config = {
  SESSION_SECRET: "a".repeat(45),
  PORT: 4000,
  APP_ORIGIN: "http://localhost",
  GEMINI_MODEL: "test",
  GEMINI_API_KEY: "fictional",
};
const input = {
  quality: 1,
  attendance: 5,
  teamwork: 4,
  comment: " Met targets ",
};
const row = present({ ...input, id: "1", reviewMonth: date("2025-04") });
it("validates independent scores and trims comments", () => {
  expect(fields.parse(input).comment).toBe("Met targets");
  for (const quality of [0, 6, 3.2, "3"])
    expect(fields.safeParse({ ...input, quality }).success).toBe(false);
  for (const comment of ["   ", "x".repeat(2001)])
    expect(fields.safeParse({ ...input, comment }).success).toBe(false);
});
it("uses Kolkata boundaries and rejects invalid months", () => {
  expect(current(new Date("2025-02-28T18:30Z"))).toBe("2025-03");
  for (const s of ["2025-00", "2024-13", "2024-2", "0000-01", "9999-02"])
    expect(month.safeParse(s).success).toBe(false);
});
it("preserves precision and gaps", () => {
  expect(row.average).toBe(10 / 3);
  expect(
    facts([row, { ...row, month: "2025-01", average: 3 }])[1],
  ).toMatchObject({ missing: 2, change: 10 / 3 - 3 });
  expect(facts([row])[0].change).toBeNull();
});
it("limits one-review claims, scopes and refreshes cache", async () => {
  const ai = assistant(config);
  const obs = { month: row.month, text: "Clear notes" };
  const value = {
    strengths: [obs],
    improvement: obs,
    actions: ["Check weekly", "Review monthly"],
  };
  generate.mockResolvedValue({ text: JSON.stringify(value) });
  await expect(ai.coach("k", "u", [])).rejects.toMatchObject({ status: 400 });
  await ai.coach("k", "u", [row]);
  await ai.coach("k", "u", [row]);
  expect(generate).toHaveBeenCalledOnce();
  expect(generate.mock.calls[0][0].config.systemInstruction).toContain(
    "Single observation",
  );
  await ai.coach("k", "u", [{ ...row, comment: "Edited" }]);
  await ai.coach("other", "u2", [row]);
  expect(generate).toHaveBeenCalledTimes(3);
  generate.mockResolvedValueOnce({
    text: JSON.stringify({
      ...value,
      improvement: { ...obs, month: "2024-01" },
    }),
  });
  await expect(ai.coach("k", "u3", [row])).rejects.toMatchObject({
    status: 503,
  });
});
it("handles missing credentials, identifiers, malformed output, timeout and quota", async () => {
  const ai = assistant(config);
  await expect(
    assistant({ ...config, GEMINI_API_KEY: "" }).draft("k", input),
  ).rejects.toMatchObject({ status: 503 });
  expect(() =>
    ai.draft("k", { ...input, comment: "demo@example.org" }),
  ).toThrow(/Remove/);
  generate
    .mockResolvedValueOnce({ text: "invalid" })
    .mockRejectedValueOnce({ name: "AbortError" })
    .mockRejectedValueOnce({ status: 429 });
  for (const status of [503, 503, 429])
    await expect(ai.draft("k", input)).rejects.toMatchObject({ status });
});

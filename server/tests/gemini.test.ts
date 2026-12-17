import { it, expect, vi } from "vitest";
import { present, date } from "../src/domain/reviews.js";
import { assistant } from "../src/services/gemini.js";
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

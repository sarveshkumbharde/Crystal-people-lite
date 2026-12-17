import { defineConfig } from "vitest/config";
export default defineConfig({
  oxc: { jsx: { runtime: "automatic" } },
  test: {
    include: ["client/tests/**/*.test.{ts,tsx}", "server/tests/**/*.test.ts"],
    unstubGlobals: true,
  },
});

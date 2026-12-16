import { defineConfig } from "prisma/config";
import { connection } from "./src/env.js";
export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  datasource: {
    url: process.env.DIRECT_URL
      ? connection(process.env.DIRECT_URL, true)
      : undefined,
  },
});

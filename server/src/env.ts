import dotenv from "dotenv";
import { fileURLToPath } from "node:url";
import { z } from "zod";
dotenv.config({ quiet: true, path: ".env" });
export function connection(value: string | undefined, migration = false) {
  try {
    const u = new URL(value ?? "");
    if (
      !["postgres:", "postgresql:"].includes(u.protocol) ||
      (migration && u.port === "6543")
    )
      throw Error();
    if (!["localhost", "127.0.0.1", "[::1]"].includes(u.hostname)) {
      if (
        u.searchParams.getAll("sslmode").join() !== "verify-full" ||
        u.searchParams.has("ssl") ||
        u.searchParams.has("uselibpqcompat") ||
        u.searchParams.has("host") ||
        u.searchParams.has("sslaccept")
      )
        throw Error();
      if (
        u.hostname.endsWith(".pooler.supabase.com") &&
        !u.searchParams.has("sslrootcert")
      ) {
        // Source runs under server/src, compiled code under server/dist/src.
        const base = new URL("../", import.meta.url);
        const root = base.pathname.endsWith("/dist/")
          ? new URL("../", base)
          : base;
        u.searchParams.set(
          "sslrootcert",
          fileURLToPath(new URL("prisma/supabase-root-2021.crt", root)),
        );
      }
      if (migration) {
        u.searchParams.set("sslmode", "require");
        u.searchParams.set("sslaccept", "strict");
        if (!u.searchParams.has("connect_timeout")) {
          u.searchParams.set("connect_timeout", "20");
        }
        const ca = u.searchParams.get("sslrootcert");
        if (ca) {
          u.searchParams.delete("sslrootcert");
          u.searchParams.set("sslcert", ca);
        }
      }
    }
    return u.href;
  } catch {
    throw Error(
      "Check PostgreSQL URL, migration port and verified TLS settings",
    );
  }
}
export function settings() {
  return z
    .object({
      SESSION_SECRET: z.string().min(32),
      APP_ORIGIN: z
        .url()
        .refine(
          (x) =>
            new URL(x).origin === x &&
            (x.startsWith("https://") ||
              (process.env.NODE_ENV !== "production" &&
                x.startsWith("http://"))),
        ),
      PORT: z.coerce.number().int().min(1).max(65535).default(4000),
      GEMINI_MODEL: z.string().trim().min(1).default("gemini-3.1-flash-lite"),
      GEMINI_API_KEY: z.string().optional(),
    })
    .parse(process.env);
}

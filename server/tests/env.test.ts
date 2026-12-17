import { readFileSync } from "node:fs";
import { X509Certificate } from "node:crypto";
import { expect, it } from "vitest";
import { connection } from "../src/env.js";

const pooler = "postgresql://demo@aws-0-eu-west-1.pooler.supabase.com";
const direct = pooler + ":5432/postgres?sslmode=verify-full";

it("uses the bundled Supabase CA for runtime and Prisma migrations", () => {
  const runtime = new URL(
    connection(pooler + ":6543/postgres?pgbouncer=true&sslmode=verify-full"),
  );
  const cli = new URL(connection(direct, true));
  const path = runtime.searchParams.get("sslrootcert")!;
  expect(new X509Certificate(readFileSync(path)).ca).toBe(true);
  expect(runtime.searchParams.get("sslmode")).toBe("verify-full");
  expect(runtime.searchParams.get("pgbouncer")).toBe("true");
  expect(cli.searchParams.get("sslcert")).toBe(path);
  expect(cli.searchParams.get("sslaccept")).toBe("strict");
  expect(cli.searchParams.get("sslmode")).toBe("require");
  expect(cli.searchParams.get("connect_timeout")).toBe("20");
});

it("keeps explicit trust settings and rejects insecure or transaction-mode migrations", () => {
  const custom = new URL(
    connection(direct + "&sslrootcert=custom.crt&connect_timeout=30", true),
  );
  expect(custom.searchParams.get("sslcert")).toBe("custom.crt");
  expect(custom.searchParams.get("connect_timeout")).toBe("30");
  expect(() => connection(direct.replace("5432", "6543"), true)).toThrow();
  expect(() => connection(direct.replace("verify-full", "disable"))).toThrow();
  expect(
    connection("postgresql://example.org/postgres?sslmode=verify-full"),
  ).not.toContain("sslrootcert");
});

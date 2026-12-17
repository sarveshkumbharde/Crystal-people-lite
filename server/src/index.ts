import { application } from "./app.js";
import { settings } from "./env.js";
import { db } from "./db/prisma.js";
try {
  const app = application();
  await db.$connect();
  const server = app.listen(settings().PORT, () =>
    console.log("Crystal People ready"),
  );
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, () => server.close(() => void db.$disconnect()));
} catch {
  console.error(
    "Startup failed. Check configuration and database availability.",
  );
  process.exitCode = 1;
}

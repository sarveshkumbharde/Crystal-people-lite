import { PrismaClient } from "@prisma/client";
import { PrismaPg } from "@prisma/adapter-pg";
import { connection } from "../env.js";

export const db = new PrismaClient({
  adapter: new PrismaPg({
    connectionString: connection(process.env.DATABASE_URL),
    max: 5,
  }),
});

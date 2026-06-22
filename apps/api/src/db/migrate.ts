import { resolve } from "node:path";
import { drizzle } from "drizzle-orm/postgres-js";
import { migrate } from "drizzle-orm/postgres-js/migrator";
import postgres from "postgres";
import { logger } from "@cadence/logger";
import { env } from "../config/env";

// Applies the migrations generated in packages/db. Run via `bun run db:migrate`.
const migrationsFolder = resolve(import.meta.dir, "../../../../packages/db/migrations");

// A dedicated single connection for migrations, separate from the app's query client.
const client = postgres(env.DATABASE_URL, { max: 1 });

try {
  await migrate(drizzle(client), { migrationsFolder });
  logger.info("Migrations applied");
} finally {
  await client.end();
}

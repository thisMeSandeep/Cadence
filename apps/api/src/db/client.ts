import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "@cadence/db";
import { env } from "../config/env";

// The single Drizzle client for the API. Query functions in this directory use it;
// nothing else opens its own connection.
const queryClient = postgres(env.DATABASE_URL);

export const db = drizzle(queryClient, { schema });

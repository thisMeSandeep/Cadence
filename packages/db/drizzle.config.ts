import { fileURLToPath } from "node:url";
import { dirname, relative, resolve } from "node:path";
import { defineConfig } from "drizzle-kit";

const here = dirname(fileURLToPath(import.meta.url));
const fromCwd = (p: string) => relative(process.cwd(), resolve(here, p)) || ".";

export default defineConfig({
  dialect: "postgresql",
  schema: fromCwd("./src/schema/index.ts"),
  out: fromCwd("./migrations"),
  dbCredentials: {
    url: process.env.DATABASE_URL ?? "",
  },
});

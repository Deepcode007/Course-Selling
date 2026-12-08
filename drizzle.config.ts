import "dotenv/config";
import { defineConfig } from "drizzle-kit";
import { getEnv } from "./src/env";

export default defineConfig({
  schema: "./src/db/schema/index.ts",
  out: "./src/db/migrations",
  dialect: "postgresql",
  dbCredentials: {
    // Offline commands such as `generate` never read database credentials.
    get url() {
      return getEnv().DATABASE_URL;
    },
  },
});

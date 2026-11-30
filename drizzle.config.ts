import { defineConfig } from "drizzle-kit"

import { env } from "./src/env.ts"

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/shared/database/tables.ts",
  out: "./drizzle",
  dbCredentials: {
    url: env.DATABASE_URL
  }
})

import { defineConfig } from "drizzle-kit"

import { env } from "./src/env.ts"

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/**/*.table.ts",
  out: "./drizzle",
  dbCredentials: {
    url: env.DATABASE_URL
  }
})

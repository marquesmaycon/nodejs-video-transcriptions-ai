import { defineConfig } from "drizzle-kit"

import { env } from "./src/env.ts"

export default defineConfig({
  dialect: "postgresql",
  // Cada vertical declara as próprias tabelas: o glob as junta sem um arquivo central que conheça as verticais
  schema: "./src/modules/*/infrastructure/storage/tables.ts",
  out: "./drizzle",
  dbCredentials: {
    url: env.DATABASE_URL
  }
})

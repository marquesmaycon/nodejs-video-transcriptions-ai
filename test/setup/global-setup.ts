import { drizzle } from "drizzle-orm/node-postgres"
import { migrate } from "drizzle-orm/node-postgres/migrator"
import { Client } from "pg"

import { assertTestDatabase } from "../helpers/assert-test-database.ts"

/**
 * Executado uma única vez pelo `node --test --test-global-setup`, antes de qualquer arquivo de teste:
 * cria o banco de teste (se não existir) e aplica as migrations do Drizzle.
 */
export async function globalSetup() {
  const databaseUrl = assertTestDatabase(process.env.DATABASE_URL)
  const databaseName = databaseUrl.pathname.slice(1)

  // Conecta no banco administrativo para poder criar o banco de teste
  const adminUrl = new URL(databaseUrl)
  adminUrl.pathname = "/postgres"
  const admin = new Client({ connectionString: adminUrl.toString() })
  await admin.connect()
  try {
    const { rowCount } = await admin.query("SELECT 1 FROM pg_database WHERE datname = $1", [databaseName])
    if (!rowCount) {
      await admin.query(`CREATE DATABASE "${databaseName}"`)
    }
  } finally {
    await admin.end()
  }

  const client = new Client({ connectionString: databaseUrl.toString() })
  await client.connect()
  try {
    await migrate(drizzle({ client }), { migrationsFolder: "./drizzle" })
  } finally {
    await client.end()
  }
}

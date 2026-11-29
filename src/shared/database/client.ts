import "dotenv/config"
import { drizzle } from "drizzle-orm/node-postgres"
import { Pool } from "pg"

import { env } from "#/env.ts"

const pool = new Pool({
  connectionString: env.DATABASE_URL
})

export const db = drizzle({ client: pool })

/** Client do banco recebido pelos repositórios via injeção de dependência. */
export type Database = typeof db

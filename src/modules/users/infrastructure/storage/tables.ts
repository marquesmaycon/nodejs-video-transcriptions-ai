import { boolean, pgEnum, pgTable, text } from "drizzle-orm/pg-core"

// Imports relativos (e não `#/`): o drizzle-kit carrega este arquivo sem a condição `development`,
// então o alias resolveria para `dist/`. Vale para todos os arquivos de tabelas e para `columns.ts`.
import { nanoidPrimaryKey, timestamps } from "../../../../shared/database/columns.ts"
import { DEFAULT_USER_ROLE, USER_ROLES } from "../../domain/role.ts"

export const userRole = pgEnum("user_role", USER_ROLES)

export const users = pgTable("users", {
  id: nanoidPrimaryKey(),
  first_name: text().notNull(),
  last_name: text().notNull(),
  email: text().notNull().unique(),
  // Hash da senha (nunca a senha em texto puro)
  password: text().notNull(),
  active: boolean().notNull().default(true),
  // Papel RBAC da conta: decide o que ela pode fazer nas rotas privadas
  role: userRole().notNull().default(DEFAULT_USER_ROLE),
  ...timestamps()
})

export type UserRow = typeof users.$inferSelect
export type NewUserRow = typeof users.$inferInsert

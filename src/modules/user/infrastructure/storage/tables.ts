import { boolean, pgTable, text } from "drizzle-orm/pg-core"

// Imports relativos (e não `#/`): o drizzle-kit carrega este arquivo sem a condição `development`,
// então o alias resolveria para `dist/`. Vale para todos os arquivos de tabelas e para `columns.ts`.
import { nanoidPrimaryKey, timestamps } from "../../../../shared/database/columns.ts"

export const users = pgTable("users", {
  id: nanoidPrimaryKey(),
  first_name: text().notNull(),
  last_name: text().notNull(),
  email: text().notNull().unique(),
  // Hash da senha (nunca a senha em texto puro)
  password: text().notNull(),
  active: boolean().notNull().default(true),
  ...timestamps()
})

export type UserRow = typeof users.$inferSelect
export type NewUserRow = typeof users.$inferInsert
/** Usuário exposto à aplicação, sem o hash da senha. */
export type User = Omit<UserRow, "password">

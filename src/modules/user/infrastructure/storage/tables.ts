import { boolean, index, pgTable, text, timestamp } from "drizzle-orm/pg-core"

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

export const refreshTokens = pgTable(
  "refresh_tokens",
  {
    id: nanoidPrimaryKey(),
    user_id: text()
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    // Hash SHA-256 do token (nunca o token em texto puro)
    token_hash: text().notNull().unique(),
    expires_at: timestamp({ withTimezone: true }).notNull(),
    // Preenchido na rotação, no sign-out ou ao detectar reuso; token revogado nunca volta a valer
    revoked_at: timestamp({ withTimezone: true }),
    ...timestamps()
  },
  // Indexa a revogação de todas as sessões de um usuário
  (table) => [index().on(table.user_id)]
)

export type UserRow = typeof users.$inferSelect
export type NewUserRow = typeof users.$inferInsert
export type RefreshTokenRow = typeof refreshTokens.$inferSelect
export type NewRefreshTokenRow = typeof refreshTokens.$inferInsert

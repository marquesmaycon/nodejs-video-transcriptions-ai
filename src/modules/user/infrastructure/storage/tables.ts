import { boolean, pgEnum, pgTable, text, timestamp } from "drizzle-orm/pg-core"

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

// Guarda só as sessões ativas (allowlist): encerrar ou substituir uma sessão apaga ou sobrescreve a linha
export const sessions = pgTable("sessions", {
  // PK no usuário: no máximo uma sessão ativa por usuário
  user_id: text()
    .primaryKey()
    .references(() => users.id, { onDelete: "cascade" }),
  // Id do token de acesso atual (claim `jti` do JWT); tokens com outro `jti` são recusados
  jti: text().notNull(),
  // Hash SHA-256 do refresh token atual (nunca o token em texto puro)
  refresh_token_hash: text().notNull().unique(),
  expires_at: timestamp({ withTimezone: true }).notNull(),
  ...timestamps()
})

export type UserRow = typeof users.$inferSelect
export type NewUserRow = typeof users.$inferInsert
export type SessionRow = typeof sessions.$inferSelect
export type NewSessionRow = typeof sessions.$inferInsert

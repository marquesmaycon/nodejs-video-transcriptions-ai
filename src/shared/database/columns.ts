import { text, timestamp } from "drizzle-orm/pg-core"
import { nanoid } from "nanoid"

// Funções (e não objetos) para que cada tabela receba builders de coluna próprios, sem compartilhar instâncias

/** Chave primária `text` gerada com nanoid na aplicação. */
export const nanoidPrimaryKey = () =>
  text()
    .primaryKey()
    .$defaultFn(() => nanoid())

/** Colunas de auditoria; `updated_at` é renovado pelo Drizzle a cada UPDATE. */
export const timestamps = () => ({
  created_at: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updated_at: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
})

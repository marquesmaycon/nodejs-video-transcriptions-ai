import { pgTable, text } from "drizzle-orm/pg-core"

export const users = pgTable("users", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique()
})

export type User = typeof users.$inferSelect

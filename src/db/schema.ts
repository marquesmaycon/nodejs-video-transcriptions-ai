import { pgTable, text, timestamp } from "drizzle-orm/pg-core"
import { nanoid } from "nanoid"

export const users = pgTable("users", {
  id: text().primaryKey(),
  name: text().notNull(),
  email: text().notNull().unique()
})

export const videos = pgTable("videos", {
  id: text()
    .primaryKey()
    .$defaultFn(() => nanoid()),
  content: text().notNull(),
  youtube_url: text().notNull(),
  youtube_id: text().notNull(),
  // Fase "expand" da migração youtube_* → video_*: nullable até todos os escritores gravarem nelas
  video_url: text(),
  video_id: text(),
  created_at: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updated_at: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
})

export type User = typeof users.$inferSelect
export type Video = typeof videos.$inferSelect
export type NewVideo = typeof videos.$inferInsert

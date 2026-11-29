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
  video_url: text().notNull(),
  video_id: text().notNull(),
  created_at: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updated_at: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
})

export const videoTranscriptions = pgTable("video_transcriptions", {
  id: text()
    .primaryKey()
    .$defaultFn(() => nanoid()),
  video_id: text()
    .notNull()
    // Um vídeo possui no máximo uma transcrição
    .unique()
    .references(() => videos.id, { onDelete: "cascade" }),
  content: text().notNull(),
  created_at: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updated_at: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
})

export type User = typeof users.$inferSelect
export type Video = typeof videos.$inferSelect
export type NewVideo = typeof videos.$inferInsert
export type VideoTranscription = typeof videoTranscriptions.$inferSelect
export type NewVideoTranscription = typeof videoTranscriptions.$inferInsert

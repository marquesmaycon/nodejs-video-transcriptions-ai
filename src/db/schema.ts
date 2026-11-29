import { integer, jsonb, pgTable, text, timestamp, unique } from "drizzle-orm/pg-core"
import { nanoid } from "nanoid"

/** Trecho da transcrição com o segundo em que começa no vídeo. */
export type TranscriptionSegment = {
  start_seconds: number
  text: string
}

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
  // `null` em transcrições antigas, geradas antes das marcações de tempo
  segments: jsonb().$type<TranscriptionSegment[]>(),
  created_at: timestamp({ withTimezone: true }).notNull().defaultNow(),
  updated_at: timestamp({ withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => new Date())
})

export const videoChapters = pgTable(
  "video_chapters",
  {
    id: text()
      .primaryKey()
      .$defaultFn(() => nanoid()),
    video_id: text()
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    title: text().notNull(),
    summary: text().notNull(),
    start_seconds: integer().notNull(),
    created_at: timestamp({ withTimezone: true }).notNull().defaultNow(),
    updated_at: timestamp({ withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => new Date())
  },
  // Barra capítulos duplicados em gerações concorrentes e indexa a busca por vídeo
  (table) => [unique().on(table.video_id, table.position)]
)

export type User = typeof users.$inferSelect
export type Video = typeof videos.$inferSelect
export type NewVideo = typeof videos.$inferInsert
export type VideoTranscription = typeof videoTranscriptions.$inferSelect
export type NewVideoTranscription = typeof videoTranscriptions.$inferInsert
export type VideoChapter = typeof videoChapters.$inferSelect
export type NewVideoChapter = typeof videoChapters.$inferInsert

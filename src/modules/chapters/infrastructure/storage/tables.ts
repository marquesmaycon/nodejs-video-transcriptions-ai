import { integer, pgTable, text, unique } from "drizzle-orm/pg-core"

import { nanoidPrimaryKey, timestamps } from "../../../../shared/database/columns.ts"
// Imports relativos (e não `#/`): o drizzle-kit carrega este arquivo sem a condição `development`,
// então o alias resolveria para `dist/`. Vale para todos os arquivos de tabelas e para `columns.ts`.
import { videos } from "../../../videos/infrastructure/storage/tables.ts"

export const videoChapters = pgTable(
  "video_chapters",
  {
    id: nanoidPrimaryKey(),
    video_id: text()
      .notNull()
      .references(() => videos.id, { onDelete: "cascade" }),
    position: integer().notNull(),
    title: text().notNull(),
    summary: text().notNull(),
    start_seconds: integer().notNull(),
    ...timestamps()
  },
  // Barra capítulos duplicados em gerações concorrentes e indexa a busca por vídeo
  (table) => [unique().on(table.video_id, table.position)]
)

export type ChapterRow = typeof videoChapters.$inferSelect
export type NewChapterRow = typeof videoChapters.$inferInsert

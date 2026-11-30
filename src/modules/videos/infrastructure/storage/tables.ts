import { pgTable, text } from "drizzle-orm/pg-core"

// Imports relativos (e não `#/`): o drizzle-kit carrega este arquivo sem a condição `development`,
// então o alias resolveria para `dist/`. Vale para todos os arquivos de tabelas e para `columns.ts`.
import { nanoidPrimaryKey, timestamps } from "../../../../shared/database/columns.ts"

export const videos = pgTable("videos", {
  id: nanoidPrimaryKey(),
  video_url: text().notNull(),
  video_id: text().notNull(),
  ...timestamps()
})

export type VideoRow = typeof videos.$inferSelect
export type NewVideoRow = typeof videos.$inferInsert

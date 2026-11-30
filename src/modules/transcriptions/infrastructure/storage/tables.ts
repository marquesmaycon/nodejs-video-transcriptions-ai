import { jsonb, pgTable, text } from "drizzle-orm/pg-core"

import { nanoidPrimaryKey, timestamps } from "../../../../shared/database/columns.ts"
import { videos } from "../../../videos/infrastructure/storage/tables.ts"
// Imports relativos (e não `#/`): o drizzle-kit carrega este arquivo sem a condição `development`,
// então o alias resolveria para `dist/`. Vale para todos os arquivos de tabelas e para `columns.ts`.
import type { TranscriptionSegment } from "../../domain/transcription-segment.ts"

export const videoTranscriptions = pgTable("video_transcriptions", {
  id: nanoidPrimaryKey(),
  video_id: text()
    .notNull()
    // Um vídeo possui no máximo uma transcrição
    .unique()
    .references(() => videos.id, { onDelete: "cascade" }),
  content: text().notNull(),
  // `null` em transcrições antigas, geradas antes das marcações de tempo
  segments: jsonb().$type<TranscriptionSegment[]>(),
  ...timestamps()
})

export type TranscriptionRow = typeof videoTranscriptions.$inferSelect
export type NewTranscriptionRow = typeof videoTranscriptions.$inferInsert

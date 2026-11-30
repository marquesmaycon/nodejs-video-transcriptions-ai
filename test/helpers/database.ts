import { sql } from "drizzle-orm"

import { assertTestDatabase } from "./assert-test-database.ts"
import { type NewChapterRow, videoChapters } from "#/modules/chapters/infrastructure/storage/tables.ts"
import type { TranscriptionSegment } from "#/modules/transcriptions/domain/transcription-segment.ts"
import {
  type NewTranscriptionRow,
  videoTranscriptions
} from "#/modules/transcriptions/infrastructure/storage/tables.ts"
import { type NewVideoRow, videos } from "#/modules/videos/infrastructure/storage/tables.ts"
import { db } from "#/shared/database/client.ts"

/** Segmentos simulados de uma transcrição com marcação de tempo. */
export const sampleSegments: TranscriptionSegment[] = [
  { start_seconds: 0, text: "Olá, bem-vindos ao curso." },
  { start_seconds: 45, text: "Agora vamos instalar o Node.js." },
  { start_seconds: 130, text: "Para encerrar, um resumo do que vimos." }
]

export async function resetDatabase() {
  assertTestDatabase(process.env.DATABASE_URL)
  await db.execute(sql`TRUNCATE TABLE ${videos} CASCADE`)
}

export async function insertVideo(values: Partial<NewVideoRow> = {}) {
  const [video] = await db
    .insert(videos)
    .values({
      video_url: "https://example.com/videos/abc123",
      video_id: "abc123",
      ...values
    })
    .returning()

  return video
}

export async function insertTranscription(
  values: Pick<NewTranscriptionRow, "video_id"> & Partial<NewTranscriptionRow>
) {
  const [transcription] = await db
    .insert(videoTranscriptions)
    .values({ content: "Transcrição existente.", segments: sampleSegments, ...values })
    .returning()

  return transcription
}

export async function insertChapter(values: Pick<NewChapterRow, "video_id"> & Partial<NewChapterRow>) {
  const [chapter] = await db
    .insert(videoChapters)
    .values({ position: 0, title: "Introdução", summary: "Apresentação do vídeo.", start_seconds: 0, ...values })
    .returning()

  return chapter
}

export async function closeDatabase() {
  await db.$client.end()
}

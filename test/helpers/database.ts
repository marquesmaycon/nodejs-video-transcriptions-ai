import { sql } from "drizzle-orm"

import { assertTestDatabase } from "./assert-test-database.ts"
import { db } from "#/db/index.ts"
import {
  type NewVideo,
  type NewVideoTranscription,
  type TranscriptionSegment,
  videos,
  videoTranscriptions
} from "#/db/schema.ts"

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

export async function insertVideo(values: Partial<NewVideo> = {}) {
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
  values: Pick<NewVideoTranscription, "video_id"> & Partial<NewVideoTranscription>
) {
  const [transcription] = await db
    .insert(videoTranscriptions)
    .values({ content: "Transcrição existente.", segments: sampleSegments, ...values })
    .returning()

  return transcription
}

export async function closeDatabase() {
  await db.$client.end()
}

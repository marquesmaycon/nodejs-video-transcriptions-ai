import { sql } from "drizzle-orm"

import { assertTestDatabase } from "./assert-test-database.ts"
import { db } from "#/db/index.ts"
import { type NewVideo, type NewVideoTranscription, videos, videoTranscriptions } from "#/db/schema.ts"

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
    .values({ content: "Transcrição existente.", ...values })
    .returning()

  return transcription
}

export async function closeDatabase() {
  await db.$client.end()
}

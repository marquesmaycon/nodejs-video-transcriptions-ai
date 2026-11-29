import { sql } from "drizzle-orm"

import { db } from "../../src/db/index.ts"
import { type NewVideo, videos } from "../../src/db/schema.ts"
import { assertTestDatabase } from "./assert-test-database.ts"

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

export async function closeDatabase() {
  await db.$client.end()
}

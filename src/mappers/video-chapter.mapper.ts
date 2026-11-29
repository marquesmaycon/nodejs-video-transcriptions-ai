import type { VideoChapter } from "#/db/schema.ts"
import { formatTimestamp } from "#/utils/format-timestamp.ts"

export function toVideoChapter(row: VideoChapter) {
  return {
    id: row.id,
    video_id: row.video_id,
    position: row.position,
    title: row.title,
    summary: row.summary,
    start_seconds: row.start_seconds,
    start_time: formatTimestamp(row.start_seconds),
    created_at: row.created_at,
    updated_at: row.updated_at
  }
}

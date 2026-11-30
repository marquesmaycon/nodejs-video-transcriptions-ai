import { formatTimestamp } from "#/modules/chapters/format-timestamp.ts"
import type { VideoChapter } from "#/modules/chapters/infrastructure/storage/table.ts"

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

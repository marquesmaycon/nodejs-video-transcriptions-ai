import type { VideoTranscription } from "#/modules/transcriptions/infrastructure/storage/table.ts"

export function toVideoTranscription(row: VideoTranscription) {
  return {
    id: row.id,
    video_id: row.video_id,
    content: row.content,
    segments: row.segments,
    created_at: row.created_at,
    updated_at: row.updated_at
  }
}

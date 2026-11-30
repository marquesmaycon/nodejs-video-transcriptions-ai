import { extractVideoId } from "#/modules/videos/extract-video-id.ts"
import type { NewVideo, Video } from "#/modules/videos/infrastructure/storage/table.ts"

export function buildVideoValues(url: string): NewVideo {
  return {
    video_url: url,
    video_id: extractVideoId(url)
  }
}

export function toVideo(row: Video) {
  return {
    id: row.id,
    video_url: row.video_url,
    video_id: row.video_id,
    created_at: row.created_at,
    updated_at: row.updated_at
  }
}

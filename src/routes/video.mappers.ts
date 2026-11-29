import type { NewVideo, Video } from "../db/schema.ts"
import type { ErrorResponse } from "../schemas/error.schema.ts"
import { extractYoutubeId } from "../utils/extract-youtube-id.ts"

export const videoNotFoundResponse: ErrorResponse = {
  error: "NOT_FOUND",
  message: "Vídeo não encontrado.",
  statusCode: 404
}

export function buildVideoValues(url: string): NewVideo {
  return {
    content: "Transcrição fake gerada para o vídeo.",
    video_url: url,
    video_id: extractYoutubeId(url)
  }
}

export function toVideoV2(row: Video) {
  return {
    id: row.id,
    content: row.content,
    video_url: row.video_url,
    video_id: row.video_id,
    created_at: row.created_at,
    updated_at: row.updated_at
  }
}

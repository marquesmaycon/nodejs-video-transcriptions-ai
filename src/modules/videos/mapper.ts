import type { Video } from "#/modules/videos/domain/video.ts"

/** Converte a entidade no formato de resposta da API. */
export function toVideo(video: Video) {
  return {
    id: video.id,
    video_url: video.url,
    video_id: video.externalId,
    created_at: video.createdAt,
    updated_at: video.updatedAt
  }
}

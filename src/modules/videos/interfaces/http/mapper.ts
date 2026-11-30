import type { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"

/** Converte o DTO de saída da aplicação no formato de resposta da API. */
export function toVideo(video: ReturnVideoDTO) {
  return {
    id: video.id,
    video_url: video.url,
    video_id: video.externalId,
    created_at: video.createdAt,
    updated_at: video.updatedAt
  }
}

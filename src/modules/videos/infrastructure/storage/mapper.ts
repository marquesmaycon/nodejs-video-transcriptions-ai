import type { Video } from "#/modules/videos/domain/video.ts"
import type { NewVideoRow } from "#/modules/videos/infrastructure/storage/tables.ts"

/** Converte a entidade de domínio nos valores de inserção da tabela. */
export function toPersistence(video: Video): NewVideoRow {
  return {
    id: video.id,
    video_url: video.url,
    video_id: video.externalId,
    created_at: video.createdAt,
    updated_at: video.updatedAt
  }
}

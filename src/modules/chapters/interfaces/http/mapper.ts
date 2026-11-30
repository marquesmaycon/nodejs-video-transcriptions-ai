import type { ReturnChapterDTO } from "#/modules/chapters/application/dto/return-chapter.dto.ts"
import { formatTimestamp } from "#/modules/chapters/domain/format-timestamp.ts"

/** Converte o DTO de saída da aplicação no formato de resposta da API. */
export function toVideoChapter(chapter: ReturnChapterDTO) {
  return {
    id: chapter.id,
    video_id: chapter.videoId,
    position: chapter.position,
    title: chapter.title,
    summary: chapter.summary,
    start_seconds: chapter.startSeconds,
    start_time: formatTimestamp(chapter.startSeconds),
    created_at: chapter.createdAt,
    updated_at: chapter.updatedAt
  }
}

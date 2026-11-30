import type { Chapter } from "#/modules/chapters/domain/chapter.ts"
import type { NewChapterRow } from "#/modules/chapters/infrastructure/storage/tables.ts"

/** Converte a entidade de domínio nos valores de inserção da tabela. */
export function toPersistence(chapter: Chapter): NewChapterRow {
  return {
    id: chapter.id,
    video_id: chapter.videoId,
    position: chapter.position,
    title: chapter.title,
    summary: chapter.summary,
    start_seconds: chapter.startSeconds,
    created_at: chapter.createdAt,
    updated_at: chapter.updatedAt
  }
}

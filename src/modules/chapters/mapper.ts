import type { Chapter } from "#/modules/chapters/domain/chapter.ts"
import { formatTimestamp } from "#/modules/chapters/format-timestamp.ts"

/** Converte a entidade no formato de resposta da API. */
export function toVideoChapter(chapter: Chapter) {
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

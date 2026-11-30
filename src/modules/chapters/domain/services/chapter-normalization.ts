import type { GeneratedChapter, RawChapter } from "#/modules/chapters/domain/generated-chapter.ts"
import { byStartSeconds } from "#/shared/utils/by-start-seconds.ts"

/**
 * Garante capítulos consistentes mesmo que o modelo erre: limita os tempos ao último trecho falado,
 * ordena, descarta tempos repetidos, força o primeiro capítulo em 0 e numera as posições.
 */
export function normalizeChapters(rawChapters: RawChapter[], lastSegmentStart: number): GeneratedChapter[] {
  const sorted = rawChapters
    .map((chapter) => ({
      title: chapter.title.trim(),
      summary: chapter.summary.trim(),
      start_seconds: Math.min(chapter.start_seconds, lastSegmentStart)
    }))
    .filter((chapter) => chapter.title.length > 0)
    .sort(byStartSeconds)

  const unique = sorted.filter(
    (chapter, index) => index === 0 || chapter.start_seconds !== sorted[index - 1]?.start_seconds
  )

  return unique.map((chapter, position) => ({
    position,
    ...chapter,
    start_seconds: position === 0 ? 0 : chapter.start_seconds
  }))
}

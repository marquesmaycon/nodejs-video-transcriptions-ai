import type { GeneratedChapter } from "#/modules/chapters/domain.ts"
import type { VideoChapter } from "#/modules/chapters/infrastructure/storage/table.ts"

export interface ChapterRepository {
  /** Lista os capítulos do vídeo na ordem em que aparecem. */
  listByVideoId(videoId: string): Promise<VideoChapter[]>
  /** Salva todos os capítulos de uma vez (atômico: ou grava todos, ou nenhum), ordenados por posição. */
  createMany(videoId: string, chapters: GeneratedChapter[]): Promise<VideoChapter[]>
  /** Remove todos os capítulos do vídeo. Retorna `false` se não havia capítulos. */
  deleteByVideoId(videoId: string): Promise<boolean>
}

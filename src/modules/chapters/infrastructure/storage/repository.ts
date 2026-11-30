import type { Chapter } from "#/modules/chapters/domain/chapter.ts"

export interface ChapterRepository {
  /** Lista os capítulos do vídeo na ordem em que aparecem. */
  listByVideoId(videoId: string): Promise<Chapter[]>
  /** Salva todos os capítulos de uma vez (atômico: ou grava todos, ou nenhum), ordenados por posição. */
  createMany(chapters: Chapter[]): Promise<Chapter[]>
  /** Remove todos os capítulos do vídeo. Retorna `false` se não havia capítulos. */
  deleteByVideoId(videoId: string): Promise<boolean>
}

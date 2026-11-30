import type { Chapter } from "#/modules/chapters/domain/chapter.ts"

/** Capítulo como a camada de aplicação o devolve (sem comportamento de domínio). */
export class ReturnChapterDTO {
  readonly id: string
  readonly videoId: string
  /** Ordem do capítulo no vídeo, começando em 0. */
  readonly position: number
  readonly title: string
  readonly summary: string
  /** Segundo do vídeo em que o capítulo começa. */
  readonly startSeconds: number
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: ReturnChapterDTO) {
    this.id = props.id
    this.videoId = props.videoId
    this.position = props.position
    this.title = props.title
    this.summary = props.summary
    this.startSeconds = props.startSeconds
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  /** Converte a entidade no DTO de saída. */
  static fromEntity(chapter: Chapter): ReturnChapterDTO {
    return new ReturnChapterDTO({
      id: chapter.id,
      videoId: chapter.videoId,
      position: chapter.position,
      title: chapter.title,
      summary: chapter.summary,
      startSeconds: chapter.startSeconds,
      createdAt: chapter.createdAt,
      updatedAt: chapter.updatedAt
    })
  }
}

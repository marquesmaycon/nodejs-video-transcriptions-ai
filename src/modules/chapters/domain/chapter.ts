import { nanoid } from "nanoid"

import type { ChapterRow } from "#/modules/chapters/infrastructure/storage/tables.ts"

export type ChapterProps = {
  id: string
  videoId: string
  /** Ordem do capítulo no vídeo, começando em 0. */
  position: number
  title: string
  summary: string
  /** Segundo do vídeo em que o capítulo começa. */
  startSeconds: number
  createdAt: Date
  updatedAt: Date
}

export type CreateChapterProps = Pick<ChapterProps, "videoId" | "position" | "title" | "summary" | "startSeconds">

/** Entidade que representa um capítulo de um vídeo. */
export class Chapter {
  readonly id: string
  readonly videoId: string
  readonly position: number
  readonly title: string
  readonly summary: string
  readonly startSeconds: number
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: ChapterProps) {
    this.id = props.id
    this.videoId = props.videoId
    this.position = props.position
    this.title = props.title
    this.summary = props.summary
    this.startSeconds = props.startSeconds
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  /** Cria um capítulo novo para o vídeo, gerando o id e os timestamps. */
  static create(props: CreateChapterProps): Chapter {
    const now = new Date()

    return new Chapter({ ...props, id: nanoid(), createdAt: now, updatedAt: now })
  }

  /** Converte a linha do banco na entidade. O capítulo já existe: instancia direto, sem gerar novos valores. */
  static toEntity(row: ChapterRow): Chapter {
    return new Chapter({
      id: row.id,
      videoId: row.video_id,
      position: row.position,
      title: row.title,
      summary: row.summary,
      startSeconds: row.start_seconds,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    })
  }
}

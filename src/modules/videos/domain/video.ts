import { nanoid } from "nanoid"

import { videoIdService } from "#/modules/videos/domain/services/video-id.ts"
import type { VideoRow } from "#/modules/videos/infrastructure/storage/tables.ts"

export type VideoProps = {
  id: string
  url: string
  /** Identificador do vídeo na plataforma de origem, extraído da URL. */
  externalId: string
  createdAt: Date
  updatedAt: Date
}

export type CreateVideoProps = { url: string }

/** Entidade que representa um vídeo cadastrado. */
export class Video {
  readonly id: string
  readonly url: string
  readonly externalId: string
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: VideoProps) {
    this.id = props.id
    this.url = props.url
    this.externalId = props.externalId
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  /** Cria um vídeo novo a partir da URL: gera o id e extrai o identificador da plataforma. */
  static create({ url }: CreateVideoProps): Video {
    const now = new Date()

    return new Video({
      id: nanoid(),
      url,
      externalId: videoIdService.extractFromUrl(url),
      createdAt: now,
      updatedAt: now
    })
  }

  /** Converte a linha do banco na entidade. O vídeo já existe: instancia direto, sem gerar novos valores. */
  static toEntity(row: VideoRow): Video {
    return new Video({
      id: row.id,
      url: row.video_url,
      externalId: row.video_id,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    })
  }
}

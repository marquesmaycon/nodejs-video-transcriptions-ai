import type { Video } from "#/modules/videos/domain/video.ts"

/** Vídeo como a camada de aplicação o devolve (sem comportamento de domínio). */
export class ReturnVideoDTO {
  readonly id: string
  readonly url: string
  /** Identificador do vídeo na plataforma de origem, extraído da URL. */
  readonly externalId: string
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: ReturnVideoDTO) {
    this.id = props.id
    this.url = props.url
    this.externalId = props.externalId
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  /** Converte a entidade no DTO de saída. */
  static fromEntity(video: Video): ReturnVideoDTO {
    return new ReturnVideoDTO({
      id: video.id,
      url: video.url,
      externalId: video.externalId,
      createdAt: video.createdAt,
      updatedAt: video.updatedAt
    })
  }
}

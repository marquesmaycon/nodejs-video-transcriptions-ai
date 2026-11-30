import { TranscriptionSegmentDTO } from "#/modules/transcriptions/application/dto/transcription-segment.dto.ts"
import type { Transcription } from "#/modules/transcriptions/domain/transcription.ts"

/** Transcrição como a camada de aplicação a devolve (sem comportamento de domínio). */
export class ReturnTranscriptionDTO {
  readonly id: string
  readonly videoId: string
  readonly content: string
  /** `null` em transcrições antigas, geradas antes das marcações de tempo. */
  readonly segments: TranscriptionSegmentDTO[] | null
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: ReturnTranscriptionDTO) {
    this.id = props.id
    this.videoId = props.videoId
    this.content = props.content
    this.segments = props.segments
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  /** Converte a entidade no DTO de saída. */
  static fromEntity(transcription: Transcription): ReturnTranscriptionDTO {
    return new ReturnTranscriptionDTO({
      id: transcription.id,
      videoId: transcription.videoId,
      content: transcription.content,
      segments: transcription.segments?.map(TranscriptionSegmentDTO.fromDomain) ?? null,
      createdAt: transcription.createdAt,
      updatedAt: transcription.updatedAt
    })
  }
}

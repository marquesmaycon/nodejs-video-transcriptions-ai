import type { TranscriptionSegment } from "#/modules/transcriptions/domain/transcription-segment.ts"

/** Trecho da transcrição com o segundo em que começa no vídeo. */
export class TranscriptionSegmentDTO {
  readonly startSeconds: number
  readonly text: string

  constructor(props: TranscriptionSegmentDTO) {
    this.startSeconds = props.startSeconds
    this.text = props.text
  }

  /** Converte o segmento de domínio no DTO. */
  static fromDomain(segment: TranscriptionSegment): TranscriptionSegmentDTO {
    return new TranscriptionSegmentDTO({ startSeconds: segment.start_seconds, text: segment.text })
  }
}

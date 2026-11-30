import { nanoid } from "nanoid"

import type { TranscriptionSegment } from "#/modules/transcriptions/domain/transcription-segment.ts"
import type { TranscriptionRow } from "#/modules/transcriptions/infrastructure/storage/tables.ts"

export type TranscriptionProps = {
  id: string
  videoId: string
  content: string
  /** `null` em transcrições antigas, geradas antes das marcações de tempo. */
  segments: TranscriptionSegment[] | null
  createdAt: Date
  updatedAt: Date
}

/** Conteúdo produzido por uma geração da transcrição (sempre com marcações de tempo). */
export type TranscriptionContent = {
  content: string
  segments: TranscriptionSegment[]
}

export type CreateTranscriptionProps = TranscriptionContent & { videoId: string }

/** Entidade que representa a transcrição da fala de um vídeo. */
export class Transcription {
  readonly id: string
  readonly videoId: string
  readonly createdAt: Date
  private _content: string
  private _segments: TranscriptionSegment[] | null
  private _updatedAt: Date

  constructor(props: TranscriptionProps) {
    this.id = props.id
    this.videoId = props.videoId
    this.createdAt = props.createdAt
    this._content = props.content
    this._segments = props.segments
    this._updatedAt = props.updatedAt
  }

  /** Cria uma transcrição nova para o vídeo, gerando o id e os timestamps. */
  static create({ videoId, content, segments }: CreateTranscriptionProps): Transcription {
    const now = new Date()

    return new Transcription({ id: nanoid(), videoId, content, segments, createdAt: now, updatedAt: now })
  }

  /** Converte a linha do banco na entidade. A transcrição já existe: instancia direto, sem gerar novos valores. */
  static toEntity(row: TranscriptionRow): Transcription {
    return new Transcription({
      id: row.id,
      videoId: row.video_id,
      content: row.content,
      segments: row.segments,
      createdAt: row.created_at,
      updatedAt: row.updated_at
    })
  }

  get content(): string {
    return this._content
  }

  get segments(): TranscriptionSegment[] | null {
    return this._segments
  }

  get updatedAt(): Date {
    return this._updatedAt
  }

  /** Substitui o conteúdo por uma nova geração (usado para regerar transcrições antigas, sem tempos). */
  regenerate({ content, segments }: TranscriptionContent): void {
    this._content = content
    this._segments = segments
    this._updatedAt = new Date()
  }
}

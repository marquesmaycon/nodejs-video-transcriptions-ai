import type { Transcription } from "#/modules/transcriptions/domain/transcription.ts"
import type { NewTranscriptionRow } from "#/modules/transcriptions/infrastructure/storage/tables.ts"

/** Converte a entidade de domínio nos valores de inserção da tabela. */
export function toPersistence(transcription: Transcription): NewTranscriptionRow {
  return {
    id: transcription.id,
    video_id: transcription.videoId,
    content: transcription.content,
    segments: transcription.segments,
    created_at: transcription.createdAt,
    updated_at: transcription.updatedAt
  }
}

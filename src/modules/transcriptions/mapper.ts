import type { Transcription } from "#/modules/transcriptions/domain/transcription.ts"

/** Converte a entidade no formato de resposta da API. */
export function toVideoTranscription(transcription: Transcription) {
  return {
    id: transcription.id,
    video_id: transcription.videoId,
    content: transcription.content,
    segments: transcription.segments,
    created_at: transcription.createdAt,
    updated_at: transcription.updatedAt
  }
}

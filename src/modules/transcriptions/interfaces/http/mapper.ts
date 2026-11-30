import type { ReturnTranscriptionDTO } from "#/modules/transcriptions/application/dto/return-transcription.dto.ts"

/** Converte o DTO de saída da aplicação no formato de resposta da API. */
export function toVideoTranscription(transcription: ReturnTranscriptionDTO) {
  return {
    id: transcription.id,
    video_id: transcription.videoId,
    content: transcription.content,
    segments:
      transcription.segments?.map((segment) => ({ start_seconds: segment.startSeconds, text: segment.text })) ?? null,
    created_at: transcription.createdAt,
    updated_at: transcription.updatedAt
  }
}

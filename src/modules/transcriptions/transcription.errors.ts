import { AiGenerationError } from "#/shared/errors/ai-generation-error.ts"
import type { ErrorResponse } from "#/shared/http/error.schema.ts"

/** Falha ao gerar a transcrição do vídeo. */
export class TranscriptionGenerationError extends AiGenerationError {
  readonly code = "TRANSCRIPTION_FAILED"
}

export const transcriptionNotFoundResponse: ErrorResponse = {
  error: "NOT_FOUND",
  message: "Transcrição não encontrada para este vídeo.",
  statusCode: 404
}

export const transcriptionAlreadyExistsResponse: ErrorResponse = {
  error: "CONFLICT",
  message: "Este vídeo já possui uma transcrição.",
  statusCode: 409
}

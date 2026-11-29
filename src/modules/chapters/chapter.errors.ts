import { AiGenerationError } from "#/shared/errors/ai-generation-error.ts"
import type { ErrorResponse } from "#/shared/http/error.schema.ts"

/** Falha ao gerar os capítulos do vídeo. */
export class ChaptersGenerationError extends AiGenerationError {
  readonly code = "CHAPTERS_FAILED"
}

export const chaptersNotFoundResponse: ErrorResponse = {
  error: "NOT_FOUND",
  message: "Capítulos não encontrados para este vídeo.",
  statusCode: 404
}

export const chaptersAlreadyExistResponse: ErrorResponse = {
  error: "CONFLICT",
  message: "Este vídeo já possui capítulos.",
  statusCode: 409
}

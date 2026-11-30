import { AiGenerationError } from "#/shared/errors/ai-generation-error.ts"
import { ConflictError } from "#/shared/errors/conflict-error.ts"
import { NotFoundError } from "#/shared/errors/not-found-error.ts"

/** Falha ao gerar a transcrição do vídeo. */
export class TranscriptionGenerationError extends AiGenerationError {
  readonly code = "TRANSCRIPTION_FAILED"
}

export class TranscriptionNotFoundError extends NotFoundError {
  constructor() {
    super("Transcrição não encontrada para este vídeo.")
  }
}

export class TranscriptionAlreadyExistsError extends ConflictError {
  constructor() {
    super("Este vídeo já possui uma transcrição.")
  }
}

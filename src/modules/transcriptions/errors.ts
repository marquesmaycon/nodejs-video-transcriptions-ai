import { AiGenerationError } from "#/shared/errors/ai-generation-error.ts"
import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"

/** Falha ao gerar a transcrição do vídeo. */
export class TranscriptionGenerationError extends AiGenerationError {
  readonly code = "TRANSCRIPTION_FAILED"
}

export class TranscriptionNotFoundError extends EntityNotFoundException {
  constructor() {
    super("Transcrição não encontrada para este vídeo.")
  }
}

export class TranscriptionAlreadyExistsError extends EntityAlreadyExistsException {
  constructor() {
    super("Este vídeo já possui uma transcrição.")
  }
}

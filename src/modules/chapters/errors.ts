import { AiGenerationError } from "#/shared/errors/ai-generation-error.ts"
import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"

/** Falha ao gerar os capítulos do vídeo. */
export class ChaptersGenerationError extends AiGenerationError {
  readonly code = "CHAPTERS_FAILED"
}

export class ChaptersNotFoundError extends EntityNotFoundException {
  constructor() {
    super("Capítulos não encontrados para este vídeo.")
  }
}

export class ChaptersAlreadyExistError extends EntityAlreadyExistsException {
  constructor() {
    super("Este vídeo já possui capítulos.")
  }
}

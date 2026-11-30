import { AiGenerationError } from "#/shared/errors/ai-generation-error.ts"
import { ConflictError } from "#/shared/errors/conflict-error.ts"
import { NotFoundError } from "#/shared/errors/not-found-error.ts"

/** Falha ao gerar os capítulos do vídeo. */
export class ChaptersGenerationError extends AiGenerationError {
  readonly code = "CHAPTERS_FAILED"
}

export class ChaptersNotFoundError extends NotFoundError {
  constructor() {
    super("Capítulos não encontrados para este vídeo.")
  }
}

export class ChaptersAlreadyExistError extends ConflictError {
  constructor() {
    super("Este vídeo já possui capítulos.")
  }
}

import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"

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

import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"

export class VideoNotFoundError extends EntityNotFoundException {
  constructor() {
    super("Vídeo não encontrado.")
  }
}

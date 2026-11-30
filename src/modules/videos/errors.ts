import { NotFoundError } from "#/shared/errors/not-found-error.ts"

export class VideoNotFoundError extends NotFoundError {
  constructor() {
    super("Vídeo não encontrado.")
  }
}

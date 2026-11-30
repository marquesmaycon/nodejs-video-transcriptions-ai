import { AiGenerationError } from "#/shared/errors/ai-generation-error.ts"

/** Falha ao gerar os capítulos do vídeo. */
export class ChaptersGenerationError extends AiGenerationError {
  readonly code = "CHAPTERS_FAILED"
}

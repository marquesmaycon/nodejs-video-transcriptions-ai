import { AiGenerationError } from "#/shared/errors/ai-generation-error.ts"

/** Falha ao gerar a transcrição do vídeo. */
export class TranscriptionGenerationError extends AiGenerationError {
  readonly code = "TRANSCRIPTION_FAILED"
}

/**
 * Falha ao gerar conteúdo no provedor de IA (mapeada para 502 pelo error handler).
 * Cada subclasse define o `code` enviado no campo `error` da resposta.
 */
export abstract class AiGenerationError extends Error {
  abstract readonly code: string

  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = new.target.name
  }
}

/** Falha ao gerar a transcrição do vídeo. */
export class TranscriptionGenerationError extends AiGenerationError {
  readonly code = "TRANSCRIPTION_FAILED"
}

/** Falha ao gerar os capítulos do vídeo. */
export class ChaptersGenerationError extends AiGenerationError {
  readonly code = "CHAPTERS_FAILED"
}

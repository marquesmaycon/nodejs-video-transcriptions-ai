/** Falha ao gerar a transcrição no provedor de IA (mapeada para 502 pelo error handler). */
export class TranscriptionGenerationError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = "TranscriptionGenerationError"
  }
}

/** Falha ao gerar os capítulos no provedor de IA (mapeada para 502 pelo error handler). */
export class ChaptersGenerationError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = "ChaptersGenerationError"
  }
}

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

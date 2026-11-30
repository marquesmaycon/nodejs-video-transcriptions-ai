/** Conflito com o estado atual do recurso (mapeado para 409 pelo error handler, com a mensagem do erro). */
export class ConflictError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = new.target.name
  }
}

/** Recurso não encontrado (mapeado para 404 pelo error handler, com a mensagem do erro). */
export class NotFoundError extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = new.target.name
  }
}

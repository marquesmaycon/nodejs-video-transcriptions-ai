/**
 * Base das exceções da camada de aplicação. Não conhece a interface (HTTP, CLI...):
 * cada interface decide como expor cada exceção.
 */
export abstract class ApplicationException extends Error {
  constructor(message: string, options?: ErrorOptions) {
    super(message, options)
    this.name = new.target.name
  }
}

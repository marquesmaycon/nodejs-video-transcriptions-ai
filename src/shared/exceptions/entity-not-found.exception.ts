import { ApplicationException } from "#/shared/exceptions/application.exception.ts"

/** A entidade buscada não existe. */
export class EntityNotFoundException extends ApplicationException {}

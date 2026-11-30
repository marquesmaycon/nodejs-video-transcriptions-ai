import { ApplicationException } from "#/shared/exceptions/application.exception.ts"

/** A entidade que se tentou criar já existe. */
export class EntityAlreadyExistsException extends ApplicationException {}

import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"

export class EmailAlreadyInUseError extends EntityAlreadyExistsException {
  constructor() {
    super("Este e-mail já está cadastrado.")
  }
}

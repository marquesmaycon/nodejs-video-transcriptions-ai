import { ApplicationException } from "#/shared/exceptions/application.exception.ts"
import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"

export class EmailAlreadyInUseError extends EntityAlreadyExistsException {
  constructor() {
    super("Este e-mail já está cadastrado.")
  }
}

/** E-mail inexistente ou senha que não confere com o hash armazenado. */
export class InvalidCredentialsError extends ApplicationException {
  constructor() {
    super("E-mail ou senha inválidos.")
  }
}

/**
 * Token ausente, inválido ou expirado, que não é o da sessão ativa (sessão encerrada, renovada ou
 * substituída por outro sign-in), ou de um usuário que não existe mais ou está inativo.
 */
export class InvalidAccessTokenError extends ApplicationException {
  constructor() {
    super("Token de acesso inválido ou expirado.")
  }
}

/** Refresh token que não é o da sessão ativa (desconhecido, já usado ou de sessão encerrada), expirado, ou de um usuário inexistente ou inativo. */
export class InvalidRefreshTokenError extends ApplicationException {
  constructor() {
    super("Refresh token inválido ou expirado.")
  }
}

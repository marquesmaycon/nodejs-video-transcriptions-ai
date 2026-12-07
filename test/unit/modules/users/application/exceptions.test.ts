import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  EmailAlreadyInUseError,
  InvalidAccessTokenError,
  InvalidCredentialsError,
  InvalidRefreshTokenError
} from "#/modules/users/application/exceptions.ts"
import { ApplicationException } from "#/shared/exceptions/application.exception.ts"
import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"

describe("erros de usuários", () => {
  it("EmailAlreadyInUseError é uma EntityAlreadyExistsException com a mensagem padrão", () => {
    const error = new EmailAlreadyInUseError()
    assert.ok(error instanceof EntityAlreadyExistsException)
    assert.equal(error.name, "EmailAlreadyInUseError")
    assert.equal(error.message, "Este e-mail já está cadastrado.")
  })

  it("InvalidCredentialsError é uma ApplicationException com a mensagem padrão", () => {
    const error = new InvalidCredentialsError()
    assert.ok(error instanceof ApplicationException)
    assert.equal(error.name, "InvalidCredentialsError")
    assert.equal(error.message, "E-mail ou senha inválidos.")
  })

  it("InvalidAccessTokenError é uma ApplicationException com a mensagem padrão", () => {
    const error = new InvalidAccessTokenError()
    assert.ok(error instanceof ApplicationException)
    assert.equal(error.name, "InvalidAccessTokenError")
    assert.equal(error.message, "Token de acesso inválido ou expirado.")
  })

  it("InvalidRefreshTokenError é uma ApplicationException com a mensagem padrão", () => {
    const error = new InvalidRefreshTokenError()
    assert.ok(error instanceof ApplicationException)
    assert.equal(error.name, "InvalidRefreshTokenError")
    assert.equal(error.message, "Refresh token inválido ou expirado.")
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { ChaptersAlreadyExistError, ChaptersNotFoundError } from "#/modules/chapters/errors.ts"
import { ConflictError } from "#/shared/errors/conflict-error.ts"
import { NotFoundError } from "#/shared/errors/not-found-error.ts"

describe("erros de capítulos", () => {
  it("ChaptersNotFoundError é um NotFoundError com a mensagem padrão", () => {
    const error = new ChaptersNotFoundError()
    assert.ok(error instanceof NotFoundError)
    assert.equal(error.message, "Capítulos não encontrados para este vídeo.")
  })

  it("ChaptersAlreadyExistError é um ConflictError com a mensagem padrão", () => {
    const error = new ChaptersAlreadyExistError()
    assert.ok(error instanceof ConflictError)
    assert.equal(error.message, "Este vídeo já possui capítulos.")
  })
})

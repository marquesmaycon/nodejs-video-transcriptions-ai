import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { ChaptersAlreadyExistError, ChaptersNotFoundError } from "#/modules/chapters/application/exceptions.ts"
import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"

describe("erros de capítulos", () => {
  it("ChaptersNotFoundError é uma EntityNotFoundException com a mensagem padrão", () => {
    const error = new ChaptersNotFoundError()
    assert.ok(error instanceof EntityNotFoundException)
    assert.equal(error.message, "Capítulos não encontrados para este vídeo.")
  })

  it("ChaptersAlreadyExistError é uma EntityAlreadyExistsException com a mensagem padrão", () => {
    const error = new ChaptersAlreadyExistError()
    assert.ok(error instanceof EntityAlreadyExistsException)
    assert.equal(error.message, "Este vídeo já possui capítulos.")
  })
})

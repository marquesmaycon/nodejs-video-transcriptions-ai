import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  TranscriptionAlreadyExistsError,
  TranscriptionNotFoundError
} from "#/modules/transcriptions/application/exceptions.ts"
import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"

describe("erros de transcrições", () => {
  it("TranscriptionNotFoundError é uma EntityNotFoundException com a mensagem padrão", () => {
    const error = new TranscriptionNotFoundError()
    assert.ok(error instanceof EntityNotFoundException)
    assert.equal(error.message, "Transcrição não encontrada para este vídeo.")
  })

  it("TranscriptionAlreadyExistsError é uma EntityAlreadyExistsException com a mensagem padrão", () => {
    const error = new TranscriptionAlreadyExistsError()
    assert.ok(error instanceof EntityAlreadyExistsException)
    assert.equal(error.message, "Este vídeo já possui uma transcrição.")
  })
})

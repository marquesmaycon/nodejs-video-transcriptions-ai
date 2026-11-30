import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { TranscriptionAlreadyExistsError, TranscriptionNotFoundError } from "#/modules/transcriptions/errors.ts"
import { ConflictError } from "#/shared/errors/conflict-error.ts"
import { NotFoundError } from "#/shared/errors/not-found-error.ts"

describe("erros de transcrições", () => {
  it("TranscriptionNotFoundError é um NotFoundError com a mensagem padrão", () => {
    const error = new TranscriptionNotFoundError()
    assert.ok(error instanceof NotFoundError)
    assert.equal(error.message, "Transcrição não encontrada para este vídeo.")
  })

  it("TranscriptionAlreadyExistsError é um ConflictError com a mensagem padrão", () => {
    const error = new TranscriptionAlreadyExistsError()
    assert.ok(error instanceof ConflictError)
    assert.equal(error.message, "Este vídeo já possui uma transcrição.")
  })
})

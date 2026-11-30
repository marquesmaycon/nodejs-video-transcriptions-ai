import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { VideoNotFoundError } from "#/modules/videos/errors.ts"
import { NotFoundError } from "#/shared/errors/not-found-error.ts"

describe("erros de vídeos", () => {
  it("VideoNotFoundError é um NotFoundError com a mensagem padrão", () => {
    const error = new VideoNotFoundError()
    assert.ok(error instanceof NotFoundError)
    assert.equal(error.name, "VideoNotFoundError")
    assert.equal(error.message, "Vídeo não encontrado.")
  })
})

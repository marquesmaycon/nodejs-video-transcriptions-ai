import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { VideoNotFoundError } from "#/modules/videos/application/exceptions.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"

describe("erros de vídeos", () => {
  it("VideoNotFoundError é uma EntityNotFoundException com a mensagem padrão", () => {
    const error = new VideoNotFoundError()
    assert.ok(error instanceof EntityNotFoundException)
    assert.equal(error.name, "VideoNotFoundError")
    assert.equal(error.message, "Vídeo não encontrado.")
  })
})

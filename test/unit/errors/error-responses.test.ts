import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  transcriptionAlreadyExistsResponse,
  transcriptionNotFoundResponse,
  videoNotFoundResponse
} from "#/errors/error-responses.ts"

describe("error-responses", () => {
  it("videoNotFoundResponse segue o formato padrão de erro 404", () => {
    assert.deepEqual(videoNotFoundResponse, {
      error: "NOT_FOUND",
      message: "Vídeo não encontrado.",
      statusCode: 404
    })
  })

  it("transcriptionNotFoundResponse segue o formato padrão de erro 404", () => {
    assert.deepEqual(transcriptionNotFoundResponse, {
      error: "NOT_FOUND",
      message: "Transcrição não encontrada para este vídeo.",
      statusCode: 404
    })
  })

  it("transcriptionAlreadyExistsResponse segue o formato padrão de erro 409", () => {
    assert.deepEqual(transcriptionAlreadyExistsResponse, {
      error: "CONFLICT",
      message: "Este vídeo já possui uma transcrição.",
      statusCode: 409
    })
  })
})

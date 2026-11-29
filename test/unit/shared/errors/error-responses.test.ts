import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  transcriptionAlreadyExistsResponse,
  transcriptionNotFoundResponse
} from "#/modules/transcriptions/transcription.errors.ts"
import { videoNotFoundResponse } from "#/modules/videos/video.errors.ts"
import {
  internalServerErrorResponse,
  responseSerializationErrorResponse,
  unauthorizedResponse
} from "#/shared/errors/error-responses.ts"

describe("error-responses", () => {
  it("unauthorizedResponse segue o formato padrão de erro 401", () => {
    assert.deepEqual(unauthorizedResponse, {
      error: "UNAUTHORIZED",
      message: "Acesso não autorizado.",
      statusCode: 401
    })
  })

  it("respostas 500 usam o código INTERNAL_SERVER_ERROR sem vazar detalhes", () => {
    assert.deepEqual(internalServerErrorResponse, {
      error: "INTERNAL_SERVER_ERROR",
      message: "Erro interno do servidor.",
      statusCode: 500
    })
    assert.deepEqual(responseSerializationErrorResponse, {
      error: "INTERNAL_SERVER_ERROR",
      message: "Erro ao gerar a resposta.",
      statusCode: 500
    })
  })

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

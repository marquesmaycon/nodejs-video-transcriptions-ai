import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  conflictResponse,
  internalServerErrorResponse,
  notFoundResponse,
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

  it("notFoundResponse e conflictResponse usam a mensagem informada", () => {
    assert.deepEqual(notFoundResponse("Vídeo não encontrado."), {
      error: "NOT_FOUND",
      message: "Vídeo não encontrado.",
      statusCode: 404
    })
    assert.deepEqual(conflictResponse("Este vídeo já possui capítulos."), {
      error: "CONFLICT",
      message: "Este vídeo já possui capítulos.",
      statusCode: 409
    })
  })
})

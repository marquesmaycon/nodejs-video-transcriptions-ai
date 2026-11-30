import assert from "node:assert/strict"
import { describe, it } from "node:test"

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
})

import type { ErrorResponse } from "#/shared/http/error.schema.ts"

export const unauthorizedResponse: ErrorResponse = {
  error: "UNAUTHORIZED",
  message: "Acesso não autorizado.",
  statusCode: 401
}

export const internalServerErrorResponse: ErrorResponse = {
  error: "INTERNAL_SERVER_ERROR",
  message: "Erro interno do servidor.",
  statusCode: 500
}

/** A resposta não bateu com o schema declarado na rota (bug do servidor, não do cliente). */
export const responseSerializationErrorResponse: ErrorResponse = {
  error: "INTERNAL_SERVER_ERROR",
  message: "Erro ao gerar a resposta.",
  statusCode: 500
}

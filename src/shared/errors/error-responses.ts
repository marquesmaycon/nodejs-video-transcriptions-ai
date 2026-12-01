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

/** Acesso negado à operação, com a mensagem da exceção. */
export function forbiddenResponse(message: string) {
  return { error: "FORBIDDEN", message, statusCode: 403 } satisfies ErrorResponse
}

/** Entidade não encontrada (`EntityNotFoundException`), com a mensagem da exceção. */
export function notFoundResponse(message: string) {
  return { error: "NOT_FOUND", message, statusCode: 404 } satisfies ErrorResponse
}

/** Entidade já existente (`EntityAlreadyExistsException`), com a mensagem da exceção. */
export function conflictResponse(message: string) {
  return { error: "CONFLICT", message, statusCode: 409 } satisfies ErrorResponse
}

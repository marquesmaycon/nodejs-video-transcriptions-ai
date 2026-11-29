import type { ErrorResponse } from "#/schemas/error.schema.ts"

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

export const videoNotFoundResponse: ErrorResponse = {
  error: "NOT_FOUND",
  message: "Vídeo não encontrado.",
  statusCode: 404
}

export const transcriptionNotFoundResponse: ErrorResponse = {
  error: "NOT_FOUND",
  message: "Transcrição não encontrada para este vídeo.",
  statusCode: 404
}

export const transcriptionAlreadyExistsResponse: ErrorResponse = {
  error: "CONFLICT",
  message: "Este vídeo já possui uma transcrição.",
  statusCode: 409
}

export const chaptersNotFoundResponse: ErrorResponse = {
  error: "NOT_FOUND",
  message: "Capítulos não encontrados para este vídeo.",
  statusCode: 404
}

export const chaptersAlreadyExistResponse: ErrorResponse = {
  error: "CONFLICT",
  message: "Este vídeo já possui capítulos.",
  statusCode: 409
}

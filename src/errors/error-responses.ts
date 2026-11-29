import type { ErrorResponse } from "#/schemas/error.schema.ts"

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

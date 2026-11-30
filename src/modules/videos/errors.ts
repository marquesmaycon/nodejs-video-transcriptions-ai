import type { ErrorResponse } from "#/shared/http/error.schema.ts"

export const videoNotFoundResponse: ErrorResponse = {
  error: "NOT_FOUND",
  message: "Vídeo não encontrado.",
  statusCode: 404
}

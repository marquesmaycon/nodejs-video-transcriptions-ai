import type { FastifyError, FastifyReply, FastifyRequest } from "fastify"
import { hasZodFastifySchemaValidationErrors, isResponseSerializationError } from "fastify-type-provider-zod"

import { ChaptersGenerationError } from "#/errors/chapters-error.ts"
import { mapDatabaseError } from "#/errors/database-error.ts"
import { TranscriptionGenerationError } from "#/errors/transcription-error.ts"
import type { ValidationErrorDetail, ValidationErrorResponse } from "#/schemas/error.schema.ts"

export function errorHandler(error: FastifyError, request: FastifyRequest, reply: FastifyReply) {
  if (hasZodFastifySchemaValidationErrors(error)) {
    const details: ValidationErrorDetail[] = error.validation.map((issue) => ({
      field: issue.instancePath.replace(/^\//, "").replaceAll("/", ".") || (error.validationContext ?? "body"),
      message: issue.message ?? "Valor inválido.",
      code: issue.keyword
    }))

    const response: ValidationErrorResponse = {
      error: "VALIDATION_ERROR",
      message: "Os dados enviados na requisição são inválidos.",
      statusCode: 400,
      details
    }

    return reply.code(400).send(response)
  }

  if (isResponseSerializationError(error)) {
    request.log.error({ err: error, issues: error.cause.issues }, "Response serialization error")
    return reply.code(500).send({
      error: "INTERNAL_SERVER_ERROR",
      message: "Erro ao gerar a resposta.",
      statusCode: 500
    })
  }

  if (error instanceof TranscriptionGenerationError) {
    request.log.error({ err: error, cause: error.cause }, "Transcription generation error")
    return reply.code(502).send({
      error: "TRANSCRIPTION_FAILED",
      message: error.message,
      statusCode: 502
    })
  }

  if (error instanceof ChaptersGenerationError) {
    request.log.error({ err: error, cause: error.cause }, "Chapters generation error")
    return reply.code(502).send({
      error: "CHAPTERS_FAILED",
      message: error.message,
      statusCode: 502
    })
  }

  const databaseError = mapDatabaseError(error)
  if (databaseError) {
    const { log, ...response } = databaseError
    const level = response.statusCode >= 500 ? "error" : "warn"
    request.log[level]({ err: error, ...log }, "Database error")
    return reply.code(response.statusCode).send(response)
  }

  const statusCode = error.statusCode && error.statusCode >= 400 ? error.statusCode : 500

  if (statusCode >= 500) {
    request.log.error(error)
    return reply.code(500).send({
      error: "INTERNAL_SERVER_ERROR",
      message: "Erro interno do servidor.",
      statusCode: 500
    })
  }

  return reply.code(statusCode).send({
    error: error.code ?? "ERROR",
    message: error.message,
    statusCode
  })
}

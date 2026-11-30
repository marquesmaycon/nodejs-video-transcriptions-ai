import type { FastifyError, FastifyReply, FastifyRequest } from "fastify"
import { hasZodFastifySchemaValidationErrors, isResponseSerializationError } from "fastify-type-provider-zod"

import { AiGenerationError } from "#/shared/errors/ai-generation-error.ts"
import { ConflictError } from "#/shared/errors/conflict-error.ts"
import { mapDatabaseError } from "#/shared/errors/database-error.ts"
import { internalServerErrorResponse, responseSerializationErrorResponse } from "#/shared/errors/error-responses.ts"
import { NotFoundError } from "#/shared/errors/not-found-error.ts"
import type { ValidationErrorDetail, ValidationErrorResponse } from "#/shared/http/error.schema.ts"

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
    return reply.code(500).send(responseSerializationErrorResponse)
  }

  if (error instanceof AiGenerationError) {
    request.log.error({ err: error, cause: error.cause }, "AI generation error")
    return reply.code(502).send({
      error: error.code,
      message: error.message,
      statusCode: 502
    })
  }

  if (error instanceof NotFoundError) {
    return reply.code(404).send({ error: "NOT_FOUND", message: error.message, statusCode: 404 })
  }

  if (error instanceof ConflictError) {
    return reply.code(409).send({ error: "CONFLICT", message: error.message, statusCode: 409 })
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
    return reply.code(500).send(internalServerErrorResponse)
  }

  return reply.code(statusCode).send({
    error: error.code ?? "ERROR",
    message: error.message,
    statusCode
  })
}

import { desc, eq } from "drizzle-orm"
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import { db } from "../db/index.ts"
import { transcriptions } from "../db/schema.ts"
import { errorResponseSchema, validationErrorResponseSchema } from "../schemas/error.schema.ts"
import {
  createTranscriptionBodySchema,
  transcriptionListSchema,
  transcriptionParamsSchema,
  transcriptionSchema
} from "../schemas/transcription.schema.ts"
import { buildTranscriptionValues, toTranscriptionV1, transcriptionNotFoundResponse } from "./transcription.mappers.ts"

export const transcriptionRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/api/v1/video/transcriptions",
    {
      schema: {
        tags: ["Transcriptions"],
        operationId: "listTranscriptions",
        summary: "Lista as transcrições",
        description: "Retorna todas as transcrições, ordenadas da mais recente para a mais antiga.",
        response: {
          200: transcriptionListSchema.describe("Lista de transcrições."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (_request, reply) => {
      const result = await db.select().from(transcriptions).orderBy(desc(transcriptions.created_at))

      return reply.code(200).send(result.map(toTranscriptionV1))
    }
  )

  app.get(
    "/api/v1/video/transcriptions/:id",
    {
      schema: {
        tags: ["Transcriptions"],
        operationId: "getTranscription",
        summary: "Detalha uma transcrição",
        description: "Retorna os detalhes de uma única transcrição a partir do seu identificador.",
        params: transcriptionParamsSchema,
        response: {
          200: transcriptionSchema.describe("Transcrição encontrada."),
          400: validationErrorResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          404: errorResponseSchema.describe("Transcrição não encontrada."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (request, reply) => {
      const [transcription] = await db
        .select()
        .from(transcriptions)
        .where(eq(transcriptions.id, request.params.id))
        .limit(1)

      if (!transcription) {
        return reply.code(404).send(transcriptionNotFoundResponse)
      }

      return reply.code(200).send(toTranscriptionV1(transcription))
    }
  )

  app.post(
    "/api/v1/video/transcriptions",
    {
      schema: {
        tags: ["Transcriptions"],
        operationId: "createTranscription",
        summary: "Cria uma transcrição",
        description: "Recebe a URL de um vídeo do YouTube, gera a transcrição e a persiste.",
        body: createTranscriptionBodySchema,
        response: {
          201: transcriptionSchema.describe("Transcrição criada."),
          400: validationErrorResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (request, reply) => {
      const [transcription] = await db
        .insert(transcriptions)
        .values(buildTranscriptionValues(request.body.url))
        .returning()

      return reply.code(201).send(toTranscriptionV1(transcription))
    }
  )
}

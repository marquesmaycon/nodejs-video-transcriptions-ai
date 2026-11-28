import { desc, eq } from "drizzle-orm"
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import { db } from "../db/index.ts"
import { transcriptions } from "../db/schema.ts"
import { errorResponseSchema, validationErrorResponseSchema } from "../schemas/error.schema.ts"
import {
  createTranscriptionBodySchema,
  transcriptionParamsSchema,
  transcriptionV2ListSchema,
  transcriptionV2Schema
} from "../schemas/transcription.schema.ts"
import { buildTranscriptionValues, toTranscriptionV2, transcriptionNotFoundResponse } from "./transcription.mappers.ts"

export const transcriptionV2Routes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/api/v2/video/transcriptions",
    {
      schema: {
        tags: ["Transcriptions"],
        operationId: "listTranscriptionsV2",
        summary: "Lista as transcrições (v2)",
        description: "Retorna todas as transcrições, ordenadas da mais recente para a mais antiga.",
        response: {
          200: transcriptionV2ListSchema.describe("Lista de transcrições."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (_request, reply) => {
      const result = await db.select().from(transcriptions).orderBy(desc(transcriptions.created_at))

      return reply.code(200).send(result.map(toTranscriptionV2))
    }
  )

  app.get(
    "/api/v2/video/transcriptions/:id",
    {
      schema: {
        tags: ["Transcriptions"],
        operationId: "getTranscriptionV2",
        summary: "Detalha uma transcrição (v2)",
        description: "Retorna os detalhes de uma única transcrição a partir do seu identificador.",
        params: transcriptionParamsSchema,
        response: {
          200: transcriptionV2Schema.describe("Transcrição encontrada."),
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

      return reply.code(200).send(toTranscriptionV2(transcription))
    }
  )

  app.post(
    "/api/v2/video/transcriptions",
    {
      schema: {
        tags: ["Transcriptions"],
        operationId: "createTranscriptionV2",
        summary: "Cria uma transcrição (v2)",
        description: "Recebe a URL de um vídeo, gera a transcrição e a persiste.",
        body: createTranscriptionBodySchema,
        response: {
          201: transcriptionV2Schema.describe("Transcrição criada."),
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

      return reply.code(201).send(toTranscriptionV2(transcription))
    }
  )
}

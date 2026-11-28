import { desc } from "drizzle-orm"
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import { db } from "../db/index.ts"
import { transcriptions } from "../db/schema.ts"
import { errorResponseSchema, validationErrorResponseSchema } from "../schemas/error.schema.ts"
import {
  createTranscriptionBodySchema,
  transcriptionListSchema,
  transcriptionSchema
} from "../schemas/transcription.schema.ts"
import { extractYoutubeId } from "../utils/extract-youtube-id.ts"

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

      return reply.code(200).send(result)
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
      const { url } = request.body

      const [transcription] = await db
        .insert(transcriptions)
        .values({
          content: "Transcrição fake gerada para o vídeo.",
          youtube_url: url,
          youtube_id: extractYoutubeId(url)
        })
        .returning()

      return reply.code(201).send(transcription)
    }
  )
}

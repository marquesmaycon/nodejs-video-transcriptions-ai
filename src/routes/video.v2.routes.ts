import { desc, eq } from "drizzle-orm"
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import { db } from "../db/index.ts"
import { videos } from "../db/schema.ts"
import { errorResponseSchema, validationErrorResponseSchema } from "../schemas/error.schema.ts"
import { createVideoBodySchema, videoParamsSchema, videoV2ListSchema, videoV2Schema } from "../schemas/video.schema.ts"
import { buildVideoValues, toVideoV2, videoNotFoundResponse } from "./video.mappers.ts"

export const videoV2Routes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/videos",
    {
      schema: {
        tags: ["Videos"],
        operationId: "listVideosV2",
        summary: "Lista os vídeos (v2)",
        description: "Retorna todos os vídeos, ordenados do mais recente para o mais antigo.",
        response: {
          200: videoV2ListSchema.describe("Lista de vídeos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (_request, reply) => {
      const result = await db.select().from(videos).orderBy(desc(videos.created_at))

      return reply.code(200).send(result.map(toVideoV2))
    }
  )

  app.get(
    "/videos/:id",
    {
      schema: {
        tags: ["Videos"],
        operationId: "getVideoV2",
        summary: "Detalha um vídeo (v2)",
        description: "Retorna os detalhes de um único vídeo a partir do seu identificador.",
        params: videoParamsSchema,
        response: {
          200: videoV2Schema.describe("Vídeo encontrado."),
          400: validationErrorResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          404: errorResponseSchema.describe("Vídeo não encontrado."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (request, reply) => {
      const [video] = await db.select().from(videos).where(eq(videos.id, request.params.id)).limit(1)

      if (!video) {
        return reply.code(404).send(videoNotFoundResponse)
      }

      return reply.code(200).send(toVideoV2(video))
    }
  )

  app.post(
    "/videos",
    {
      schema: {
        tags: ["Videos"],
        operationId: "createVideoV2",
        summary: "Cadastra um vídeo (v2)",
        description: "Recebe a URL de um vídeo, gera a transcrição do seu conteúdo e persiste o vídeo.",
        body: createVideoBodySchema,
        response: {
          201: videoV2Schema.describe("Vídeo cadastrado."),
          400: validationErrorResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (request, reply) => {
      const [video] = await db.insert(videos).values(buildVideoValues(request.body.url)).returning()

      return reply.code(201).send(toVideoV2(video))
    }
  )
}

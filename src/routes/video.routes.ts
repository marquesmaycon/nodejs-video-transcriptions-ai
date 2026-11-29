import { desc, eq } from "drizzle-orm"
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import { db } from "../db/index.ts"
import { videos } from "../db/schema.ts"
import { errorResponseSchema, validationErrorResponseSchema } from "../schemas/error.schema.ts"
import { createVideoBodySchema, videoListSchema, videoParamsSchema, videoSchema } from "../schemas/video.schema.ts"
import { buildVideoValues, toVideoV1, videoNotFoundResponse } from "./video.mappers.ts"

export const videoRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/videos",
    {
      schema: {
        tags: ["Videos"],
        operationId: "listVideos",
        summary: "Lista os vídeos",
        description: "Retorna todos os vídeos, ordenados do mais recente para o mais antigo.",
        response: {
          200: videoListSchema.describe("Lista de vídeos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (_request, reply) => {
      const result = await db.select().from(videos).orderBy(desc(videos.created_at))

      return reply.code(200).send(result.map(toVideoV1))
    }
  )

  app.get(
    "/videos/:id",
    {
      schema: {
        tags: ["Videos"],
        operationId: "getVideo",
        summary: "Detalha um vídeo",
        description: "Retorna os detalhes de um único vídeo a partir do seu identificador.",
        params: videoParamsSchema,
        response: {
          200: videoSchema.describe("Vídeo encontrado."),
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

      return reply.code(200).send(toVideoV1(video))
    }
  )

  app.post(
    "/videos",
    {
      schema: {
        tags: ["Videos"],
        operationId: "createVideo",
        summary: "Cadastra um vídeo",
        description: "Recebe a URL de um vídeo do YouTube, gera a transcrição do seu conteúdo e persiste o vídeo.",
        body: createVideoBodySchema,
        response: {
          201: videoSchema.describe("Vídeo cadastrado."),
          400: validationErrorResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (request, reply) => {
      const [video] = await db.insert(videos).values(buildVideoValues(request.body.url)).returning()

      return reply.code(201).send(toVideoV1(video))
    }
  )
}

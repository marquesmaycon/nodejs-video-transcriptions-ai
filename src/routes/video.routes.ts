import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import { videoNotFoundResponse } from "#/errors/error-responses.ts"
import { toVideo } from "#/mappers/video.mapper.ts"
import { badRequestResponseSchema, errorResponseSchema } from "#/schemas/error.schema.ts"
import { createVideoBodySchema, videoListSchema, videoParamsSchema, videoSchema } from "#/schemas/video.schema.ts"
import { videoService } from "#/services/video.service.ts"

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
      const result = await videoService.list()

      return reply.code(200).send(result.map(toVideo))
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
          400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          404: errorResponseSchema.describe("Vídeo não encontrado."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (request, reply) => {
      const video = await videoService.findById(request.params.id)

      if (!video) {
        return reply.code(404).send(videoNotFoundResponse)
      }

      return reply.code(200).send(toVideo(video))
    }
  )

  app.post(
    "/videos",
    {
      schema: {
        tags: ["Videos"],
        operationId: "createVideo",
        summary: "Cadastra um vídeo",
        description:
          "Recebe a URL de um vídeo e o persiste. A transcrição é gerada à parte, em `POST /videos/:id/transcriptions`.",
        body: createVideoBodySchema,
        response: {
          201: videoSchema.describe("Vídeo cadastrado."),
          400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (request, reply) => {
      const video = await videoService.create(request.body.url)

      return reply.code(201).send(toVideo(video))
    }
  )
}

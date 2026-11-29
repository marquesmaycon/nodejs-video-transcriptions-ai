import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import { toVideo } from "#/modules/videos/video.mapper.ts"
import {
  createVideoBodySchema,
  videoListSchema,
  videoParamsSchema,
  videoSchema
} from "#/modules/videos/video.schema.ts"
import { findVideoOrFail, videoService } from "#/modules/videos/video.service.ts"
import { commonErrorResponses, errorResponseSchema, inputErrorResponses } from "#/shared/http/error.schema.ts"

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
          ...commonErrorResponses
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
          ...inputErrorResponses,
          404: errorResponseSchema.describe("Vídeo não encontrado.")
        }
      }
    },
    async (request, reply) => {
      const video = await findVideoOrFail(request.params.id)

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
          ...inputErrorResponses
        }
      }
    },
    async (request, reply) => {
      const video = await videoService.create(request.body.url)

      return reply.code(201).send(toVideo(video))
    }
  )
}

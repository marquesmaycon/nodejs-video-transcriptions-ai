import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import { z } from "zod"

import {
  chaptersAlreadyExistResponse,
  chaptersNotFoundResponse,
  videoNotFoundResponse
} from "#/errors/error-responses.ts"
import { toVideoChapter } from "#/mappers/video-chapter.mapper.ts"
import { badRequestResponseSchema, errorResponseSchema } from "#/schemas/error.schema.ts"
import { videoParamsSchema } from "#/schemas/video.schema.ts"
import { videoChapterListSchema } from "#/schemas/video-chapter.schema.ts"
import { videoService } from "#/services/video.service.ts"
import { videoChapterService } from "#/services/video-chapter.service.ts"

export const videoChapterRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get(
    "/videos/:id/chapters",
    {
      schema: {
        tags: ["Chapters"],
        operationId: "listVideoChapters",
        summary: "Lista os capítulos de um vídeo",
        description:
          "Retorna os capítulos do vídeo na ordem em que aparecem. A lista é vazia se ainda não foram gerados.",
        params: videoParamsSchema,
        response: {
          200: videoChapterListSchema.describe("Lista de capítulos."),
          400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          404: errorResponseSchema.describe("Vídeo não encontrado."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (request, reply) => {
      const video = await videoService.findById(request.params.id)
      if (!video) return reply.code(404).send(videoNotFoundResponse)

      const chapters = await videoChapterService.listByVideoId(video.id)

      return reply.code(200).send(chapters.map(toVideoChapter))
    }
  )

  app.post(
    "/videos/:id/chapters",
    {
      schema: {
        tags: ["Chapters"],
        operationId: "createVideoChapters",
        summary: "Gera os capítulos de um vídeo",
        description:
          "Executa o workflow de capítulos: usa a transcrição com tempos do vídeo (gerando-a, ou regerando " +
          "transcrições antigas sem tempos), divide-a em capítulos temáticos com o agente de IA (Mastra + Gemini) " +
          "e os persiste. Os capítulos só são gerados se o vídeo ainda não os possui.",
        params: videoParamsSchema,
        response: {
          201: videoChapterListSchema.describe("Capítulos gerados."),
          400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          404: errorResponseSchema.describe("Vídeo não encontrado."),
          409: errorResponseSchema.describe("O vídeo já possui capítulos."),
          500: errorResponseSchema.describe("Erro interno do servidor."),
          502: errorResponseSchema.describe("Falha ao gerar a transcrição ou os capítulos no provedor de IA.")
        }
      }
    },
    async (request, reply) => {
      const video = await videoService.findById(request.params.id)
      if (!video) return reply.code(404).send(videoNotFoundResponse)

      // Verifica antes de chamar a IA para não gastar uma geração à toa.
      // Requisições concorrentes ainda são barradas pela constraint UNIQUE (vira 409 no error handler).
      const existing = await videoChapterService.listByVideoId(video.id)
      if (existing.length > 0) {
        return reply.code(409).send(chaptersAlreadyExistResponse)
      }

      const chapters = await videoChapterService.generateForVideo(video)

      return reply.code(201).send(chapters.map(toVideoChapter))
    }
  )

  app.delete(
    "/videos/:id/chapters",
    {
      schema: {
        tags: ["Chapters"],
        operationId: "deleteVideoChapters",
        summary: "Remove os capítulos de um vídeo",
        description: "Apaga todos os capítulos do vídeo informado, permitindo gerá-los novamente.",
        params: videoParamsSchema,
        response: {
          204: z.null().describe("Capítulos removidos."),
          400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          404: errorResponseSchema.describe("Vídeo ou capítulos não encontrados."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (request, reply) => {
      const video = await videoService.findById(request.params.id)
      if (!video) return reply.code(404).send(videoNotFoundResponse)

      const deleted = await videoChapterService.deleteByVideoId(video.id)
      if (!deleted) return reply.code(404).send(chaptersNotFoundResponse)

      return reply.code(204).send(null)
    }
  )
}

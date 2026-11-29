import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import { z } from "zod"

import { chaptersAlreadyExistResponse, chaptersNotFoundResponse } from "#/modules/chapters/chapter.errors.ts"
import { toVideoChapter } from "#/modules/chapters/chapter.mapper.ts"
import type { ChapterRepository } from "#/modules/chapters/chapter.repository.ts"
import { videoChapterListSchema } from "#/modules/chapters/chapter.schema.ts"
import { videoChapterService } from "#/modules/chapters/chapter.service.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/transcription.repository.ts"
import type { VideoRepository } from "#/modules/videos/video.repository.ts"
import { videoParamsSchema } from "#/modules/videos/video.schema.ts"
import { findVideoOrFail } from "#/modules/videos/video.service.ts"
import { errorResponseSchema, inputErrorResponses } from "#/shared/http/error.schema.ts"

export type VideoChapterRoutesOptions = {
  videoRepository: VideoRepository
  transcriptionRepository: TranscriptionRepository
  chapterRepository: ChapterRepository
}

export const videoChapterRoutes: FastifyPluginAsyncZod<VideoChapterRoutesOptions> = async (
  app,
  { videoRepository, transcriptionRepository, chapterRepository }
) => {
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
          ...inputErrorResponses,
          404: errorResponseSchema.describe("Vídeo não encontrado.")
        }
      }
    },
    async (request, reply) => {
      const video = await findVideoOrFail(videoRepository, request.params.id)

      const chapters = await chapterRepository.listByVideoId(video.id)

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
          ...inputErrorResponses,
          404: errorResponseSchema.describe("Vídeo não encontrado."),
          409: errorResponseSchema.describe("O vídeo já possui capítulos."),
          502: errorResponseSchema.describe("Falha ao gerar a transcrição ou os capítulos no provedor de IA.")
        }
      }
    },
    async (request, reply) => {
      const video = await findVideoOrFail(videoRepository, request.params.id)

      // Verifica antes de chamar a IA para não gastar uma geração à toa.
      // Requisições concorrentes ainda são barradas pela constraint UNIQUE (vira 409 no error handler).
      const existing = await chapterRepository.listByVideoId(video.id)
      if (existing.length > 0) {
        return reply.code(409).send(chaptersAlreadyExistResponse)
      }

      const chapters = await videoChapterService.generateForVideo(video, { transcriptionRepository, chapterRepository })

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
          ...inputErrorResponses,
          404: errorResponseSchema.describe("Vídeo ou capítulos não encontrados.")
        }
      }
    },
    async (request, reply) => {
      const video = await findVideoOrFail(videoRepository, request.params.id)

      const deleted = await chapterRepository.deleteByVideoId(video.id)
      if (!deleted) return reply.code(404).send(chaptersNotFoundResponse)

      return reply.code(204).send(null)
    }
  )
}

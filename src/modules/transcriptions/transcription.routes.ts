import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import { z } from "zod"

import {
  transcriptionAlreadyExistsResponse,
  transcriptionNotFoundResponse
} from "#/modules/transcriptions/transcription.errors.ts"
import { toVideoTranscription } from "#/modules/transcriptions/transcription.mapper.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/transcription.repository.ts"
import { videoTranscriptionSchema } from "#/modules/transcriptions/transcription.schema.ts"
import { videoTranscriptionService } from "#/modules/transcriptions/transcription.service.ts"
import type { VideoRepository } from "#/modules/videos/video.repository.ts"
import { videoParamsSchema } from "#/modules/videos/video.schema.ts"
import { findVideoOrFail } from "#/modules/videos/video.service.ts"
import { errorResponseSchema, inputErrorResponses } from "#/shared/http/error.schema.ts"

export type VideoTranscriptionRoutesOptions = {
  videoRepository: VideoRepository
  transcriptionRepository: TranscriptionRepository
}

export const videoTranscriptionRoutes: FastifyPluginAsyncZod<VideoTranscriptionRoutesOptions> = async (
  app,
  { videoRepository, transcriptionRepository }
) => {
  app.get(
    "/videos/:id/transcriptions",
    {
      schema: {
        tags: ["Transcriptions"],
        operationId: "getVideoTranscription",
        summary: "Detalha a transcrição de um vídeo",
        description: "Retorna a transcrição do vídeo informado.",
        params: videoParamsSchema,
        response: {
          200: videoTranscriptionSchema.describe("Transcrição encontrada."),
          ...inputErrorResponses,
          404: errorResponseSchema.describe("Vídeo ou transcrição não encontrados.")
        }
      }
    },
    async (request, reply) => {
      const video = await findVideoOrFail(videoRepository, request.params.id)

      const transcription = await transcriptionRepository.findByVideoId(video.id)
      if (!transcription) return reply.code(404).send(transcriptionNotFoundResponse)

      return reply.code(200).send(toVideoTranscription(transcription))
    }
  )

  app.post(
    "/videos/:id/transcriptions",
    {
      schema: {
        tags: ["Transcriptions"],
        operationId: "createVideoTranscription",
        summary: "Gera a transcrição de um vídeo",
        description:
          "Gera a transcrição da fala do vídeo, dividida em segmentos com marcação de tempo, " +
          "com o agente de IA (Mastra + Gemini) e a persiste. " +
          "Cada vídeo pode ter apenas uma transcrição.",
        params: videoParamsSchema,
        response: {
          201: videoTranscriptionSchema.describe("Transcrição gerada."),
          ...inputErrorResponses,
          404: errorResponseSchema.describe("Vídeo não encontrado."),
          409: errorResponseSchema.describe("O vídeo já possui uma transcrição."),
          502: errorResponseSchema.describe("Falha ao gerar a transcrição no provedor de IA.")
        }
      }
    },
    async (request, reply) => {
      const video = await findVideoOrFail(videoRepository, request.params.id)

      // Verifica antes de chamar a IA para não gastar uma geração à toa.
      // Requisições concorrentes ainda são barradas pela constraint UNIQUE (vira 409 no error handler).
      if (await transcriptionRepository.findByVideoId(video.id)) {
        return reply.code(409).send(transcriptionAlreadyExistsResponse)
      }

      const generated = await videoTranscriptionService.generate(video.video_url)
      const transcription = await transcriptionRepository.create(video.id, generated)

      return reply.code(201).send(toVideoTranscription(transcription))
    }
  )

  app.delete(
    "/videos/:id/transcriptions",
    {
      schema: {
        tags: ["Transcriptions"],
        operationId: "deleteVideoTranscription",
        summary: "Remove a transcrição de um vídeo",
        description: "Apaga a transcrição do vídeo informado, permitindo gerá-la novamente.",
        params: videoParamsSchema,
        response: {
          204: z.null().describe("Transcrição removida."),
          ...inputErrorResponses,
          404: errorResponseSchema.describe("Vídeo ou transcrição não encontrados.")
        }
      }
    },
    async (request, reply) => {
      const video = await findVideoOrFail(videoRepository, request.params.id)

      const deleted = await transcriptionRepository.deleteByVideoId(video.id)
      if (!deleted) return reply.code(404).send(transcriptionNotFoundResponse)

      return reply.code(204).send(null)
    }
  )
}

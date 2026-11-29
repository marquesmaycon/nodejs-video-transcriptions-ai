import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import { z } from "zod"

import {
  transcriptionAlreadyExistsResponse,
  transcriptionNotFoundResponse,
  videoNotFoundResponse
} from "#/errors/error-responses.ts"
import { toVideoTranscription } from "#/mappers/video-transcription.mapper.ts"
import { badRequestResponseSchema, errorResponseSchema } from "#/schemas/error.schema.ts"
import { videoParamsSchema } from "#/schemas/video.schema.ts"
import { videoTranscriptionSchema } from "#/schemas/video-transcription.schema.ts"
import { videoService } from "#/services/video.service.ts"
import { videoTranscriptionService } from "#/services/video-transcription.service.ts"

export const videoTranscriptionRoutes: FastifyPluginAsyncZod = async (app) => {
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
          400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          404: errorResponseSchema.describe("Vídeo ou transcrição não encontrados."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (request, reply) => {
      const video = await videoService.findById(request.params.id)
      if (!video) return reply.code(404).send(videoNotFoundResponse)

      const transcription = await videoTranscriptionService.findByVideoId(video.id)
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
          400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          404: errorResponseSchema.describe("Vídeo não encontrado."),
          409: errorResponseSchema.describe("O vídeo já possui uma transcrição."),
          500: errorResponseSchema.describe("Erro interno do servidor."),
          502: errorResponseSchema.describe("Falha ao gerar a transcrição no provedor de IA.")
        }
      }
    },
    async (request, reply) => {
      const video = await videoService.findById(request.params.id)
      if (!video) return reply.code(404).send(videoNotFoundResponse)

      // Verifica antes de chamar a IA para não gastar uma geração à toa.
      // Requisições concorrentes ainda são barradas pela constraint UNIQUE (vira 409 no error handler).
      if (await videoTranscriptionService.findByVideoId(video.id)) {
        return reply.code(409).send(transcriptionAlreadyExistsResponse)
      }

      const generated = await videoTranscriptionService.generate(video.video_url)
      const transcription = await videoTranscriptionService.create(video.id, generated)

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
          400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
          401: errorResponseSchema.describe("Acesso não autorizado."),
          404: errorResponseSchema.describe("Vídeo ou transcrição não encontrados."),
          500: errorResponseSchema.describe("Erro interno do servidor.")
        }
      }
    },
    async (request, reply) => {
      const video = await videoService.findById(request.params.id)
      if (!video) return reply.code(404).send(videoNotFoundResponse)

      const deleted = await videoTranscriptionService.deleteByVideoId(video.id)
      if (!deleted) return reply.code(404).send(transcriptionNotFoundResponse)

      return reply.code(204).send(null)
    }
  )
}

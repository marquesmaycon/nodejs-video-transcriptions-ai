import type { FastifySchema } from "fastify"
import { z } from "zod"

import { videoTranscriptionSchema } from "#/modules/transcriptions/interfaces/http/schemas/schemas.ts"
import { videoParamsSchema } from "#/modules/videos/interfaces/http/schemas/schemas.ts"
import { errorResponseSchema, inputErrorResponses } from "#/shared/http/error.schema.ts"

export const getVideoTranscriptionSchema = {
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
} satisfies FastifySchema

export const createVideoTranscriptionSchema = {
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
} satisfies FastifySchema

export const deleteVideoTranscriptionSchema = {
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
} satisfies FastifySchema

import type { FastifySchema } from "fastify"
import { z } from "zod"

import { videoChapterListSchema } from "#/modules/chapters/interfaces/http/schemas/schemas.ts"
import { videoParamsSchema } from "#/modules/videos/interfaces/http/schemas/schemas.ts"
import { errorResponseSchema, inputErrorResponses } from "#/shared/http/error.schema.ts"

export const listVideoChaptersSchema = {
  tags: ["Chapters"],
  operationId: "listVideoChapters",
  summary: "Lista os capítulos de um vídeo",
  description: "Retorna os capítulos do vídeo na ordem em que aparecem. A lista é vazia se ainda não foram gerados.",
  params: videoParamsSchema,
  response: {
    200: videoChapterListSchema.describe("Lista de capítulos."),
    ...inputErrorResponses,
    404: errorResponseSchema.describe("Vídeo não encontrado.")
  }
} satisfies FastifySchema

export const createVideoChaptersSchema = {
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
} satisfies FastifySchema

export const deleteVideoChaptersSchema = {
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
} satisfies FastifySchema

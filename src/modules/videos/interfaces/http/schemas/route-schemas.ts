import type { FastifySchema } from "fastify"

import {
  createVideoBodySchema,
  videoListSchema,
  videoParamsSchema,
  videoSchema
} from "#/modules/videos/interfaces/http/schemas/schemas.ts"
import { commonErrorResponses, errorResponseSchema, inputErrorResponses } from "#/shared/http/error.schema.ts"

export const listVideosSchema = {
  tags: ["Videos"],
  operationId: "listVideos",
  summary: "Lista os vídeos",
  description: "Retorna todos os vídeos, ordenados do mais recente para o mais antigo.",
  response: {
    200: videoListSchema.describe("Lista de vídeos."),
    ...commonErrorResponses
  }
} satisfies FastifySchema

export const getVideoByIdSchema = {
  tags: ["Videos"],
  operationId: "getVideoById",
  summary: "Detalha um vídeo",
  description: "Retorna os detalhes de um único vídeo a partir do seu identificador.",
  params: videoParamsSchema,
  response: {
    200: videoSchema.describe("Vídeo encontrado."),
    ...inputErrorResponses,
    404: errorResponseSchema.describe("Vídeo não encontrado.")
  }
} satisfies FastifySchema

export const createVideoSchema = {
  tags: ["Videos"],
  operationId: "createVideo",
  summary: "Cadastra um vídeo",
  description:
    "Recebe a URL de um vídeo e o persiste. A transcrição e os capítulos são gerados em background logo após o cadastro: até ficarem prontos, as leituras deles respondem 404 / lista vazia.",
  body: createVideoBodySchema,
  response: {
    201: videoSchema.describe("Vídeo cadastrado."),
    ...inputErrorResponses
  }
} satisfies FastifySchema

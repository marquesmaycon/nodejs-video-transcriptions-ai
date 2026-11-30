import { z } from "zod"

import { timestampsShape, VIDEO_ID_EXAMPLE } from "#/shared/http/common.schema.ts"

export const createVideoBodySchema = z
  .object({
    url: z
      .url({ protocol: /^https?$/, error: 'O campo "url" deve ser uma URL http(s) válida.' })
      .describe("URL pública do vídeo (http ou https).")
      .meta({ example: "https://example.com/videos/dQw4w9WgXcQ" })
  })
  .meta({ id: "CreateVideoBody" })

// Sem .meta({ id }): o @fastify/swagger não resolve $ref em params/querystring
export const videoParamsSchema = z.object({
  id: z
    .string()
    .min(1, { error: 'O parâmetro "id" é obrigatório.' })
    .describe("Identificador único do vídeo.")
    .meta({ example: VIDEO_ID_EXAMPLE })
})

export const videoSchema = z
  .object({
    id: z.string().describe("Identificador único do vídeo.").meta({ example: VIDEO_ID_EXAMPLE }),
    video_url: z
      .string()
      .describe("URL do vídeo informada na criação.")
      .meta({ example: "https://example.com/videos/dQw4w9WgXcQ" }),
    video_id: z.string().describe("ID do vídeo na plataforma de origem.").meta({ example: "dQw4w9WgXcQ" }),
    ...timestampsShape
  })
  .meta({ id: "Video" })

export const videoListSchema = z.array(videoSchema)

export type CreateVideoBody = z.infer<typeof createVideoBodySchema>
export type VideoParams = z.infer<typeof videoParamsSchema>

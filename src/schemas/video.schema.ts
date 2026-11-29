import { z } from "zod"

const YOUTUBE_URL_REGEX =
  /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)[\w-]{11}(?:[?&#].*)?$/

export const createVideoBodySchema = z
  .object({
    url: z
      .url({ error: 'O campo "url" deve ser uma URL válida.' })
      .regex(YOUTUBE_URL_REGEX, { error: 'O campo "url" deve ser uma URL válida do YouTube.' })
      .describe("URL do vídeo do YouTube (watch, youtu.be, embed, shorts ou live).")
      .meta({ example: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })
  })
  .meta({ id: "CreateVideoBody" })

// Sem .meta({ id }): o @fastify/swagger não resolve $ref em params/querystring
export const videoParamsSchema = z.object({
  id: z
    .string()
    .min(1, { error: 'O parâmetro "id" é obrigatório.' })
    .describe("Identificador único do vídeo.")
    .meta({ example: "V1StGXR8_Z5jdHi6B-myT" })
})

export const videoSchema = z
  .object({
    id: z.string().describe("Identificador único do vídeo.").meta({ example: "V1StGXR8_Z5jdHi6B-myT" }),
    content: z.string().describe("Texto transcrito do vídeo."),
    youtube_url: z
      .string()
      .describe("URL do vídeo informada na criação.")
      .meta({ example: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }),
    youtube_id: z.string().describe("ID de 11 caracteres do vídeo no YouTube.").meta({ example: "dQw4w9WgXcQ" }),
    created_at: z.date().describe("Data de criação (ISO 8601)."),
    updated_at: z.date().describe("Data da última atualização (ISO 8601).")
  })
  .meta({ id: "Video" })

export const videoListSchema = z.array(videoSchema)

export const videoV2Schema = z
  .object({
    id: z.string().describe("Identificador único do vídeo.").meta({ example: "V1StGXR8_Z5jdHi6B-myT" }),
    content: z.string().describe("Texto transcrito do vídeo."),
    video_url: z
      .string()
      .describe("URL do vídeo informada na criação.")
      .meta({ example: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }),
    video_id: z.string().describe("ID do vídeo na plataforma de origem.").meta({ example: "dQw4w9WgXcQ" }),
    created_at: z.date().describe("Data de criação (ISO 8601)."),
    updated_at: z.date().describe("Data da última atualização (ISO 8601).")
  })
  .meta({ id: "VideoV2" })

export const videoV2ListSchema = z.array(videoV2Schema)

export type CreateVideoBody = z.infer<typeof createVideoBodySchema>
export type VideoParams = z.infer<typeof videoParamsSchema>

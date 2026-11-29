import { z } from "zod"

import { timestampsShape, VIDEO_ID_EXAMPLE } from "#/shared/http/common.schema.ts"

export const videoChapterSchema = z
  .object({
    id: z.string().describe("Identificador único do capítulo.").meta({ example: "Ch4pT3r_qW3eR7tY-uI1x" }),
    video_id: z
      .string()
      .describe("Identificador do vídeo ao qual o capítulo pertence.")
      .meta({ example: VIDEO_ID_EXAMPLE }),
    position: z.number().int().describe("Ordem do capítulo no vídeo, começando em 0.").meta({ example: 0 }),
    title: z.string().describe("Título do capítulo.").meta({ example: "Introdução" }),
    summary: z.string().describe("Resumo do que é tratado no capítulo."),
    start_seconds: z.number().int().describe("Segundo do vídeo em que o capítulo começa.").meta({ example: 95 }),
    start_time: z
      .string()
      .describe("Início do capítulo em `mm:ss` (ou `h:mm:ss`), no formato de capítulos do YouTube.")
      .meta({ example: "01:35" }),
    ...timestampsShape
  })
  .meta({ id: "VideoChapter" })

export const videoChapterListSchema = z.array(videoChapterSchema)

export type VideoChapterResponse = z.infer<typeof videoChapterSchema>

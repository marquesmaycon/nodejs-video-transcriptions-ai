import { z } from "zod"

export const videoTranscriptionSchema = z
  .object({
    id: z.string().describe("Identificador único da transcrição.").meta({ example: "Xk9fT2pL_qW3eR7tY-uI1" }),
    video_id: z
      .string()
      .describe("Identificador do vídeo ao qual a transcrição pertence.")
      .meta({ example: "V1StGXR8_Z5jdHi6B-myT" }),
    content: z.string().describe("Texto transcrito da fala do vídeo."),
    created_at: z.date().describe("Data de criação (ISO 8601)."),
    updated_at: z.date().describe("Data da última atualização (ISO 8601).")
  })
  .meta({ id: "VideoTranscription" })

export type VideoTranscriptionResponse = z.infer<typeof videoTranscriptionSchema>

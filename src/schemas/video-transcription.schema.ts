import { z } from "zod"

export const transcriptionSegmentSchema = z
  .object({
    start_seconds: z.number().int().describe("Segundo do vídeo em que o trecho começa.").meta({ example: 42 }),
    text: z.string().describe("Texto falado no trecho.")
  })
  .meta({ id: "TranscriptionSegment" })

export const videoTranscriptionSchema = z
  .object({
    id: z.string().describe("Identificador único da transcrição.").meta({ example: "Xk9fT2pL_qW3eR7tY-uI1" }),
    video_id: z
      .string()
      .describe("Identificador do vídeo ao qual a transcrição pertence.")
      .meta({ example: "V1StGXR8_Z5jdHi6B-myT" }),
    content: z.string().describe("Texto transcrito da fala do vídeo."),
    segments: z
      .array(transcriptionSegmentSchema)
      .nullable()
      .describe("Trechos da fala com marcação de tempo. `null` em transcrições antigas, sem tempos."),
    created_at: z.date().describe("Data de criação (ISO 8601)."),
    updated_at: z.date().describe("Data da última atualização (ISO 8601).")
  })
  .meta({ id: "VideoTranscription" })

export type VideoTranscriptionResponse = z.infer<typeof videoTranscriptionSchema>

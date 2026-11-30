import { z } from "zod"

import { timestampsShape, VIDEO_ID_EXAMPLE } from "#/shared/http/common.schema.ts"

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
      .meta({ example: VIDEO_ID_EXAMPLE }),
    content: z.string().describe("Texto transcrito da fala do vídeo."),
    segments: z
      .array(transcriptionSegmentSchema)
      .nullable()
      .describe("Trechos da fala com marcação de tempo. `null` em transcrições antigas, sem tempos."),
    ...timestampsShape
  })
  .meta({ id: "VideoTranscription" })

export type VideoTranscriptionResponse = z.infer<typeof videoTranscriptionSchema>

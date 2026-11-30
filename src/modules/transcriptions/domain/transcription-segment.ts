import { z } from "zod"

/**
 * Formatos de domínio que circulam entre agentes, services, workflow e banco.
 * Sem `.meta({ id })` de propósito: não são registrados no Swagger (os schemas da API ficam em `interfaces/http/schemas/schemas.ts`).
 */

/** Trecho da transcrição com o segundo em que começa no vídeo. */
export const transcriptionSegmentSchema = z.object({
  start_seconds: z.number().int().min(0),
  text: z.string()
})

export type TranscriptionSegment = z.infer<typeof transcriptionSegmentSchema>

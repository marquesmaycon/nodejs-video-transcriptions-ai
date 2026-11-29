import { z } from "zod"

/**
 * Formatos de domínio que circulam entre agentes, services, workflow e banco.
 * Sem `.meta({ id })` de propósito: não são registrados no Swagger (os schemas da API ficam nos demais arquivos).
 */

/** Trecho da transcrição com o segundo em que começa no vídeo. */
export const transcriptionSegmentSchema = z.object({
  start_seconds: z.number().int().min(0),
  text: z.string()
})

/** Capítulo como o agente devolve, antes da normalização. */
export const rawChapterSchema = z.object({
  title: z.string(),
  summary: z.string(),
  start_seconds: z.number().int().min(0)
})

/** Capítulo normalizado e numerado, pronto para ser salvo. */
export const generatedChapterSchema = rawChapterSchema.extend({
  position: z.number().int().min(0)
})

export type TranscriptionSegment = z.infer<typeof transcriptionSegmentSchema>
export type RawChapter = z.infer<typeof rawChapterSchema>
export type GeneratedChapter = z.infer<typeof generatedChapterSchema>

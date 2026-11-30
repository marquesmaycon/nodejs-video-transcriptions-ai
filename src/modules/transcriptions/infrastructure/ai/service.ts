import { z } from "zod"

import {
  type TranscriptionSegment,
  transcriptionSegmentSchema
} from "#/modules/transcriptions/domain/transcription-segment.ts"
import { TranscriptionGenerationError } from "#/modules/transcriptions/infrastructure/ai/errors.ts"
import { buildPrompt } from "#/shared/ai/build-prompt.ts"
import { mastra } from "#/shared/ai/mastra.ts"
import { byStartSeconds } from "#/shared/utils/by-start-seconds.ts"

/** Texto salvo em `content` quando o vídeo não tem fala. */
export const NO_SPEECH_CONTENT = "[SEM FALA]"

export type GeneratedTranscription = {
  content: string
  segments: TranscriptionSegment[]
}

const transcriptionOutputSchema = z.object({ segments: z.array(transcriptionSegmentSchema) })

/** Ordena os segmentos por tempo, descarta os vazios e monta o texto corrido. */
function toGeneratedTranscription(rawSegments: TranscriptionSegment[]): GeneratedTranscription {
  const segments = rawSegments
    .map((segment) => ({ start_seconds: segment.start_seconds, text: segment.text.trim() }))
    .filter((segment) => segment.text.length > 0)
    .sort(byStartSeconds)

  const content = segments.length > 0 ? segments.map((segment) => segment.text).join("\n\n") : NO_SPEECH_CONTENT

  return { content, segments }
}

/**
 * Exposto como objeto para que os testes possam substituir métodos
 * (via `mock.method`), por exemplo `generate`, sem chamar o Gemini.
 */
export const videoTranscriptionService = {
  /** Envia o vídeo ao agente de transcrição (Mastra + Gemini) e retorna o texto e os segmentos com tempo. */
  async generate(videoUrl: string): Promise<GeneratedTranscription> {
    const agent = mastra.getAgent("transcriptionAgent")

    let segments: TranscriptionSegment[] | undefined
    try {
      const result = await agent.generate(
        buildPrompt("Transcreva a fala deste vídeo, dividida em segmentos com marcação de tempo.", {
          files: [{ url: videoUrl, mediaType: "video/mp4" }]
        }),
        { structuredOutput: { schema: transcriptionOutputSchema } }
      )
      segments = result.object?.segments
    } catch (error) {
      throw new TranscriptionGenerationError("Falha ao gerar a transcrição do vídeo.", { cause: error })
    }

    if (!segments) {
      throw new TranscriptionGenerationError("O modelo não retornou nenhuma transcrição.")
    }

    return toGeneratedTranscription(segments)
  }
}

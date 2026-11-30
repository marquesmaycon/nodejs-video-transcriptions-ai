import { z } from "zod"

import type { TranscriptionGenerator } from "#/modules/transcriptions/application/ports/transcription-generator.ts"
import { buildTranscriptionContent } from "#/modules/transcriptions/domain/services/transcription-content.ts"
import {
  type TranscriptionSegment,
  transcriptionSegmentSchema
} from "#/modules/transcriptions/domain/transcription-segment.ts"
import { TranscriptionGenerationError } from "#/modules/transcriptions/infrastructure/ai/errors.ts"
import { buildPrompt } from "#/shared/ai/build-prompt.ts"
import { mastra } from "#/shared/ai/mastra.ts"

const transcriptionOutputSchema = z.object({ segments: z.array(transcriptionSegmentSchema) })

/** Implementa o `TranscriptionGenerator`: envia o vídeo ao agente de transcrição (Mastra + Gemini). */
export const generateTranscription: TranscriptionGenerator = async (videoUrl) => {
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

  return buildTranscriptionContent(segments)
}

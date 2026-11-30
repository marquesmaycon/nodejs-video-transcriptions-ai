import { z } from "zod"

import {
  type GeneratedChapter,
  type RawChapter,
  rawChapterSchema
} from "#/modules/chapters/domain/generated-chapter.ts"
import { normalizeChapters } from "#/modules/chapters/domain/services/chapter-normalization.ts"
import { formatTimestamp } from "#/modules/chapters/domain/services/timestamp.ts"
import { ChaptersGenerationError } from "#/modules/chapters/infrastructure/ai/errors.ts"
import type { TranscriptionSegment } from "#/modules/transcriptions/domain/transcription-segment.ts"
import { buildPrompt } from "#/shared/ai/build-prompt.ts"
import { mastra } from "#/shared/ai/mastra.ts"

const chaptersOutputSchema = z.object({ chapters: z.array(rawChapterSchema) })

/** Monta o texto enviado ao agente: uma linha `[mm:ss] texto` por segmento. */
export function formatSegmentsForPrompt(segments: TranscriptionSegment[]) {
  return segments.map((segment) => `[${formatTimestamp(segment.start_seconds)}] ${segment.text}`).join("\n")
}

/**
 * Envia a transcrição com tempos ao agente de capítulos (Mastra + Gemini) e retorna os capítulos normalizados.
 * Usado pelo step `generate-chapters` do workflow.
 */
export async function generateChapters(segments: TranscriptionSegment[]): Promise<GeneratedChapter[]> {
  const lastSegment = segments.at(-1)
  if (!lastSegment) {
    throw new ChaptersGenerationError("O vídeo não possui fala para gerar capítulos.")
  }

  const agent = mastra.getAgent("chaptersAgent")

  let rawChapters: RawChapter[] | undefined
  try {
    const result = await agent.generate(
      buildPrompt(`Divida esta transcrição em capítulos:\n\n${formatSegmentsForPrompt(segments)}`),
      { structuredOutput: { schema: chaptersOutputSchema } }
    )
    rawChapters = result.object?.chapters
  } catch (error) {
    throw new ChaptersGenerationError("Falha ao gerar os capítulos do vídeo.", { cause: error })
  }

  const chapters = normalizeChapters(rawChapters ?? [], lastSegment.start_seconds)
  if (chapters.length === 0) {
    throw new ChaptersGenerationError("O modelo não retornou nenhum capítulo.")
  }

  return chapters
}

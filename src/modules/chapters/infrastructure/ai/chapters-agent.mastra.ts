import { z } from "zod"

import {
  type GeneratedChapter,
  type RawChapter,
  rawChapterSchema
} from "#/modules/chapters/domain/generated-chapter.ts"
import { timestampService } from "#/modules/chapters/domain/services/timestamp.ts"
import { ChaptersGenerationError } from "#/modules/chapters/infrastructure/ai/errors.ts"
import {
  type ChaptersWorkflowDependencies,
  createChaptersWorkflowContext
} from "#/modules/chapters/infrastructure/ai/workflow-context.ts"
import type { TranscriptionSegment } from "#/modules/transcriptions/domain/transcription-segment.ts"
import { buildPrompt } from "#/shared/ai/build-prompt.ts"
import { mastra } from "#/shared/ai/mastra.ts"
import { takeStepError } from "#/shared/ai/step-errors.ts"
import { byStartSeconds } from "#/shared/utils/by-start-seconds.ts"

const chaptersOutputSchema = z.object({ chapters: z.array(rawChapterSchema) })

/** Monta o texto enviado ao agente: uma linha `[mm:ss] texto` por segmento. */
export function formatSegmentsForPrompt(segments: TranscriptionSegment[]) {
  return segments.map((segment) => `[${timestampService.format(segment.start_seconds)}] ${segment.text}`).join("\n")
}

/**
 * Garante capítulos consistentes mesmo que o modelo erre: limita os tempos ao último trecho falado,
 * ordena, descarta tempos repetidos, força o primeiro capítulo em 0 e numera as posições.
 */
export function normalizeChapters(rawChapters: RawChapter[], lastSegmentStart: number): GeneratedChapter[] {
  const sorted = rawChapters
    .map((chapter) => ({
      title: chapter.title.trim(),
      summary: chapter.summary.trim(),
      start_seconds: Math.min(chapter.start_seconds, lastSegmentStart)
    }))
    .filter((chapter) => chapter.title.length > 0)
    .sort(byStartSeconds)

  const unique = sorted.filter(
    (chapter, index) => index === 0 || chapter.start_seconds !== sorted[index - 1]?.start_seconds
  )

  return unique.map((chapter, position) => ({
    position,
    ...chapter,
    start_seconds: position === 0 ? 0 : chapter.start_seconds
  }))
}

/**
 * Exposto como objeto para que os testes possam substituir métodos
 * (via `mock.method`), por exemplo `generate`, sem chamar o Gemini.
 */
export const videoChapterService = {
  /**
   * Executa o workflow de capítulos (transcrição com tempos → capítulos → persistência) e devolve os
   * capítulos salvos. Os repositórios são repassados aos steps pelo `RequestContext`. Em caso de falha, relança o erro original do step para que o error handler o
   * mapeie (502 da IA, 409 de constraint etc.).
   */
  async generateForVideo(video: { id: string; url: string }, dependencies: ChaptersWorkflowDependencies) {
    const run = await mastra.getWorkflow("videoChaptersWorkflow").createRun()
    const result = await run.start({
      inputData: { videoId: video.id, videoUrl: video.url },
      requestContext: createChaptersWorkflowContext(dependencies)
    })

    // O Mastra serializa o erro em `result.error`; o original (com a classe) fica guardado pelos steps
    const stepError = takeStepError(run.runId)
    if (result.status === "failed") throw stepError ?? result.error
    if (result.status !== "success") {
      throw new Error(`O workflow de capítulos terminou com status "${result.status}".`)
    }

    return dependencies.chapterRepository.listByVideoId(video.id)
  },

  /** Envia a transcrição com tempos ao agente de capítulos (Mastra + Gemini) e retorna os capítulos normalizados. */
  async generate(segments: TranscriptionSegment[]): Promise<GeneratedChapter[]> {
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
}

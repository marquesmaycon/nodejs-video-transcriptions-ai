import { asc, eq } from "drizzle-orm"
import { z } from "zod"

import { mastra } from "#/mastra.ts"
import { type GeneratedChapter, type RawChapter, rawChapterSchema } from "#/modules/chapters/chapter.domain.ts"
import { ChaptersGenerationError } from "#/modules/chapters/chapter.errors.ts"
import { videoChapters } from "#/modules/chapters/chapter.table.ts"
import { formatTimestamp } from "#/modules/chapters/format-timestamp.ts"
import type { TranscriptionSegment } from "#/modules/transcriptions/transcription.domain.ts"
import type { Video } from "#/modules/videos/video.table.ts"
import { buildPrompt } from "#/shared/ai/build-prompt.ts"
import { takeStepError } from "#/shared/ai/step-errors.ts"
import { db } from "#/shared/database/client.ts"
import { byStartSeconds } from "#/shared/utils/by-start-seconds.ts"

const chaptersOutputSchema = z.object({ chapters: z.array(rawChapterSchema) })

/** Monta o texto enviado ao agente: uma linha `[mm:ss] texto` por segmento. */
export function formatSegmentsForPrompt(segments: TranscriptionSegment[]) {
  return segments.map((segment) => `[${formatTimestamp(segment.start_seconds)}] ${segment.text}`).join("\n")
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
  /** Lista os capítulos do vídeo na ordem em que aparecem. */
  async listByVideoId(videoId: string) {
    return db
      .select()
      .from(videoChapters)
      .where(eq(videoChapters.video_id, videoId))
      .orderBy(asc(videoChapters.position))
  },

  /** Salva todos os capítulos em um único INSERT (atômico: ou grava todos, ou nenhum). */
  async createMany(videoId: string, chapters: GeneratedChapter[]) {
    const rows = await db
      .insert(videoChapters)
      .values(chapters.map((chapter) => ({ video_id: videoId, ...chapter })))
      .returning()
    return rows.sort((a, b) => a.position - b.position)
  },

  /** Remove todos os capítulos do vídeo. Retorna `false` se não havia capítulos. */
  async deleteByVideoId(videoId: string) {
    const deleted = await db
      .delete(videoChapters)
      .where(eq(videoChapters.video_id, videoId))
      .returning({ id: videoChapters.id })
    return deleted.length > 0
  },

  /**
   * Executa o workflow de capítulos (transcrição com tempos → capítulos → persistência) e devolve os
   * capítulos salvos. Em caso de falha, relança o erro original do step para que o error handler o
   * mapeie (502 da IA, 409 de constraint etc.).
   */
  async generateForVideo(video: Pick<Video, "id" | "video_url">) {
    const run = await mastra.getWorkflow("videoChaptersWorkflow").createRun()
    const result = await run.start({ inputData: { videoId: video.id, videoUrl: video.video_url } })

    // O Mastra serializa o erro em `result.error`; o original (com a classe) fica guardado pelos steps
    const stepError = takeStepError(run.runId)
    if (result.status === "failed") throw stepError ?? result.error
    if (result.status !== "success") {
      throw new Error(`O workflow de capítulos terminou com status "${result.status}".`)
    }

    return videoChapterService.listByVideoId(video.id)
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

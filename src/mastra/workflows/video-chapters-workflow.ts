import { createStep, createWorkflow } from "@mastra/core/workflows"
import { z } from "zod"

import { captureStepError } from "#/mastra/workflows/step-errors.ts"
import { videoChapterService } from "#/services/video-chapter.service.ts"
import { videoTranscriptionService } from "#/services/video-transcription.service.ts"

const segmentSchema = z.object({ start_seconds: z.number().int(), text: z.string() })

const chapterSchema = z.object({
  position: z.number().int(),
  title: z.string(),
  summary: z.string(),
  start_seconds: z.number().int()
})

const workflowInputSchema = z.object({ videoId: z.string(), videoUrl: z.string() })

/** Lê a transcrição do vídeo; gera e salva se não existir, ou regera se for antiga (sem tempos). */
const ensureTranscriptionStep = createStep({
  id: "ensure-transcription",
  inputSchema: workflowInputSchema,
  outputSchema: z.object({ videoId: z.string(), segments: z.array(segmentSchema) }),
  execute: async ({ inputData, runId }) =>
    captureStepError(runId, async () => {
      const { videoId, videoUrl } = inputData
      const existing = await videoTranscriptionService.findByVideoId(videoId)

      if (existing?.segments) {
        return { videoId, segments: existing.segments }
      }

      const generated = await videoTranscriptionService.generate(videoUrl)
      if (existing) {
        await videoTranscriptionService.update(videoId, generated)
      } else {
        await videoTranscriptionService.create(videoId, generated)
      }

      return { videoId, segments: generated.segments }
    })
})

const generateChaptersStep = createStep({
  id: "generate-chapters",
  inputSchema: z.object({ videoId: z.string(), segments: z.array(segmentSchema) }),
  outputSchema: z.object({ videoId: z.string(), chapters: z.array(chapterSchema) }),
  execute: async ({ inputData, runId }) =>
    captureStepError(runId, async () => ({
      videoId: inputData.videoId,
      chapters: await videoChapterService.generate(inputData.segments)
    }))
})

const saveChaptersStep = createStep({
  id: "save-chapters",
  inputSchema: z.object({ videoId: z.string(), chapters: z.array(chapterSchema) }),
  outputSchema: z.object({ chapterIds: z.array(z.string()) }),
  execute: async ({ inputData, runId }) =>
    captureStepError(runId, async () => {
      const rows = await videoChapterService.createMany(inputData.videoId, inputData.chapters)
      return { chapterIds: rows.map((row) => row.id) }
    })
})

/**
 * Transcrição (com tempos) → capítulos → persistência, em cadeia.
 * Importe sempre via `mastra.getWorkflow("videoChaptersWorkflow")`, nunca este arquivo direto:
 * os services importam o `mastra`, e importar o workflow primeiro criaria um ciclo de inicialização.
 */
export const videoChaptersWorkflow = createWorkflow({
  id: "video-chapters",
  description: "Garante a transcrição com tempos de um vídeo, gera os capítulos com IA e os salva.",
  inputSchema: workflowInputSchema,
  outputSchema: z.object({ chapterIds: z.array(z.string()) })
})
  .then(ensureTranscriptionStep)
  .then(generateChaptersStep)
  .then(saveChaptersStep)
  .commit()

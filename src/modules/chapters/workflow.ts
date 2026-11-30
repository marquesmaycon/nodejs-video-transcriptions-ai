import { createStep, createWorkflow } from "@mastra/core/workflows"
import { z } from "zod"

import { generatedChapterSchema } from "#/modules/chapters/domain.ts"
import { videoChapterService } from "#/modules/chapters/service.ts"
import { getWorkflowDependency } from "#/modules/chapters/workflow-context.ts"
import { Transcription } from "#/modules/transcriptions/domain/transcription.ts"
import { transcriptionSegmentSchema } from "#/modules/transcriptions/domain/transcription-segment.ts"
import { videoTranscriptionService } from "#/modules/transcriptions/service.ts"
import { captureStepError } from "#/shared/ai/step-errors.ts"

// Contratos entre os steps: a saída de cada um é a entrada do seguinte
const workflowInputSchema = z.object({ videoId: z.string(), videoUrl: z.string() })
const videoSegmentsSchema = z.object({ videoId: z.string(), segments: z.array(transcriptionSegmentSchema) })
const videoChaptersSchema = z.object({ videoId: z.string(), chapters: z.array(generatedChapterSchema) })
const workflowOutputSchema = z.object({ chapterIds: z.array(z.string()) })

/** Lê a transcrição do vídeo; gera e salva se não existir, ou regera se for antiga (sem tempos). */
const ensureTranscriptionStep = createStep({
  id: "ensure-transcription",
  inputSchema: workflowInputSchema,
  outputSchema: videoSegmentsSchema,
  execute: async ({ inputData, runId, requestContext }) =>
    captureStepError(runId, async () => {
      const transcriptionRepository = getWorkflowDependency(requestContext, "transcriptionRepository")
      const { videoId, videoUrl } = inputData
      const existing = await transcriptionRepository.findByVideoId(videoId)

      if (existing?.segments) {
        return { videoId, segments: existing.segments }
      }

      const generated = await videoTranscriptionService.generate(videoUrl)
      if (existing) {
        existing.regenerate(generated)
        await transcriptionRepository.update(existing)
      } else {
        await transcriptionRepository.create(Transcription.create({ videoId, ...generated }))
      }

      return { videoId, segments: generated.segments }
    })
})

const generateChaptersStep = createStep({
  id: "generate-chapters",
  inputSchema: videoSegmentsSchema,
  outputSchema: videoChaptersSchema,
  execute: async ({ inputData, runId }) =>
    captureStepError(runId, async () => ({
      videoId: inputData.videoId,
      chapters: await videoChapterService.generate(inputData.segments)
    }))
})

const saveChaptersStep = createStep({
  id: "save-chapters",
  inputSchema: videoChaptersSchema,
  outputSchema: workflowOutputSchema,
  execute: async ({ inputData, runId, requestContext }) =>
    captureStepError(runId, async () => {
      const chapterRepository = getWorkflowDependency(requestContext, "chapterRepository")
      const rows = await chapterRepository.createMany(inputData.videoId, inputData.chapters)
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
  outputSchema: workflowOutputSchema
})
  .then(ensureTranscriptionStep)
  .then(generateChaptersStep)
  .then(saveChaptersStep)
  .commit()

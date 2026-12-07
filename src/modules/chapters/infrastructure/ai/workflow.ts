import { createStep, createWorkflow } from "@mastra/core/workflows"
import { z } from "zod"

import { Chapter } from "#/modules/chapters/domain/chapter.ts"
import { generatedChapterSchema } from "#/modules/chapters/domain/generated-chapter.ts"
import { generateChapters } from "#/modules/chapters/infrastructure/ai/chapters-agent.mastra.ts"
import { getWorkflowDependency } from "#/modules/chapters/infrastructure/ai/workflow-context.ts"
import { Transcription } from "#/modules/transcriptions/domain/transcription.ts"
import { transcriptionSegmentSchema } from "#/modules/transcriptions/domain/transcription-segment.ts"
import { generateTranscription } from "#/modules/transcriptions/infrastructure/ai/transcription-generator.mastra.ts"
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

      const generated = await generateTranscription(videoUrl)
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
      chapters: await generateChapters(inputData.segments)
    }))
})

const saveChaptersStep = createStep({
  id: "save-chapters",
  inputSchema: videoChaptersSchema,
  outputSchema: workflowOutputSchema,
  execute: async ({ inputData, runId, requestContext }) =>
    captureStepError(runId, async () => {
      const chapterRepository = getWorkflowDependency(requestContext, "chapterRepository")
      const { videoId } = inputData
      const chapters = await chapterRepository.createMany(
        inputData.chapters.map(({ position, title, summary, start_seconds }) =>
          Chapter.create({ videoId, position, title, summary, startSeconds: start_seconds })
        )
      )
      return { chapterIds: chapters.map((chapter) => chapter.id) }
    })
})

/**
 * Transcrição (com tempos) → capítulos → persistência, em cadeia.
 * Importe sempre via `mastra.getWorkflow("videoChaptersWorkflow")`, nunca este arquivo direto:
 * os adapters de IA e o `chapters-generator.mastra.ts` importam o `mastra`, e importar o workflow primeiro criaria um ciclo de inicialização.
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

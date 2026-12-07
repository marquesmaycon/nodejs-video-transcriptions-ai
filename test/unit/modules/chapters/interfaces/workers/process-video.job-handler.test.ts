import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { type Job, UnrecoverableError } from "bullmq"

import type { CreateVideoChaptersDTO } from "#/modules/chapters/application/dto/create-video-chapters.dto.ts"
import type { ReturnChapterDTO } from "#/modules/chapters/application/dto/return-chapter.dto.ts"
import { ChaptersAlreadyExistError } from "#/modules/chapters/application/exceptions.ts"
import { ProcessVideoJobHandler } from "#/modules/chapters/interfaces/workers/process-video.job-handler.ts"
import { VideoNotFoundError } from "#/modules/videos/application/exceptions.ts"
import type { VideoProcessingJobData } from "#/modules/videos/infrastructure/queue/video-processing.queue.ts"
import type { UseCase } from "#/shared/application/use-case.ts"
import { AiGenerationError } from "#/shared/errors/ai-generation-error.ts"

const job = { data: { videoId: "vid_1" } } as Job<VideoProcessingJobData>

/** Use case de capítulos que registra os vídeos recebidos e executa `behavior` (para simular erros). */
function makeCreateVideoChapters(behavior: () => Promise<void> = async () => {}) {
  const calls: string[] = []
  const useCase: UseCase<CreateVideoChaptersDTO, ReturnChapterDTO[]> = {
    execute: async ({ videoId }) => {
      calls.push(videoId)
      await behavior()
      return []
    }
  }
  return { useCase, calls }
}

class FakeAiError extends AiGenerationError {
  readonly code = "FAKE_FAILED"
}

describe("ProcessVideoJobHandler", () => {
  it("gera os capítulos (e com eles a transcrição) do vídeo do job", async () => {
    const { useCase, calls } = makeCreateVideoChapters()

    await new ProcessVideoJobHandler(useCase).handle(job)

    assert.deepEqual(calls, ["vid_1"])
  })

  it("conclui sem erro quando os capítulos já existem", async () => {
    const { useCase } = makeCreateVideoChapters(async () => {
      throw new ChaptersAlreadyExistError()
    })

    await new ProcessVideoJobHandler(useCase).handle(job)
  })

  it("falha sem retentativas quando o vídeo não existe", async () => {
    const { useCase } = makeCreateVideoChapters(async () => {
      throw new VideoNotFoundError()
    })

    await assert.rejects(new ProcessVideoJobHandler(useCase).handle(job), (error) => {
      assert.ok(error instanceof UnrecoverableError)
      assert.equal(error.message, "Vídeo não encontrado.")
      return true
    })
  })

  it("repassa as demais falhas para o BullMQ retentar", async () => {
    const failure = new FakeAiError("Falha na IA.")
    const { useCase } = makeCreateVideoChapters(async () => {
      throw failure
    })

    await assert.rejects(new ProcessVideoJobHandler(useCase).handle(job), (error) => error === failure)
  })
})

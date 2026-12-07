import type { Worker } from "bullmq"

import type { CreateVideoChaptersDTO } from "#/modules/chapters/application/dto/create-video-chapters.dto.ts"
import type { ReturnChapterDTO } from "#/modules/chapters/application/dto/return-chapter.dto.ts"
import { ProcessVideoJobHandler } from "#/modules/chapters/interfaces/workers/process-video.job-handler.ts"
import { createVideoProcessingWorker } from "#/modules/chapters/interfaces/workers/video-processing.worker.ts"
import type { UseCase } from "#/shared/application/use-case.ts"
import type { RedisClient } from "#/shared/cache/client.ts"

export type ChaptersWorkersDeps = {
  connection: RedisClient
  createVideoChapters: UseCase<CreateVideoChaptersDTO, ReturnChapterDTO[]>
}

/** Inicia todos os workers da vertical de capítulos, que já começam a consumir as filas. */
export function startChaptersWorkers({ connection, createVideoChapters }: ChaptersWorkersDeps): Worker[] {
  return [createVideoProcessingWorker(connection, new ProcessVideoJobHandler(createVideoChapters))]
}

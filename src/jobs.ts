import { CreateVideoChaptersUseCase } from "#/modules/chapters/application/create-video-chapters.use-case.ts"
import { generateVideoChapters } from "#/modules/chapters/infrastructure/ai/chapters-generator.mastra.ts"
import { DrizzleChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.drizzle.ts"
import { DrizzleTranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.drizzle.ts"
import { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"
import { RedisVideoCache } from "#/modules/videos/infrastructure/storage/cache.redis.ts"
import { DrizzleVideoRepository } from "#/modules/videos/infrastructure/storage/repository.drizzle.ts"
import { ProcessVideoJobHandler } from "#/modules/videos/interfaces/queue/process-video.job-handler.ts"
import { createVideoProcessingWorker } from "#/modules/videos/interfaces/queue/video-processing.worker.ts"
import { redis } from "#/shared/cache/client.ts"
import { db } from "#/shared/database/client.ts"

/**
 * Composition root dos background jobs: monta os workers com as implementações concretas, que já começam a consumir as filas.
 * Usado pelo `worker.ts` e pelos testes.
 */
export function buildWorkers() {
  const transcriptionRepository = new DrizzleTranscriptionRepository(db)
  const chapterRepository = new DrizzleChapterRepository(db)
  const getVideoById = new GetVideoByIdUseCase({
    videoRepository: new DrizzleVideoRepository(db),
    videoCache: new RedisVideoCache(redis)
  })

  const processVideo = new ProcessVideoJobHandler(
    new CreateVideoChaptersUseCase({ getVideoById, transcriptionRepository, chapterRepository, generateVideoChapters })
  )

  return [createVideoProcessingWorker(redis, processVideo)]
}

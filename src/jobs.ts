import type { Worker } from "bullmq"

import { CreateVideoChaptersUseCase } from "#/modules/chapters/application/create-video-chapters.use-case.ts"
import { generateVideoChapters } from "#/modules/chapters/infrastructure/ai/chapters-generator.mastra.ts"
import { DrizzleChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.drizzle.ts"
import { startChaptersWorkers } from "#/modules/chapters/interfaces/workers/index.ts"
import { DrizzleTranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.drizzle.ts"
import { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"
import { RedisVideoCache } from "#/modules/videos/infrastructure/storage/cache.redis.ts"
import { DrizzleVideoRepository } from "#/modules/videos/infrastructure/storage/repository.drizzle.ts"
import { redis } from "#/shared/cache/client.ts"
import { db } from "#/shared/database/client.ts"

/**
 * Composition root dos background jobs: monta as dependências concretas e inicia os workers de cada vertical
 * (cada uma expõe os seus em `interfaces/workers/index.ts`). Usado pelo `worker.ts` e pelos testes.
 */
export function buildWorkers(): Worker[] {
  const transcriptionRepository = new DrizzleTranscriptionRepository(db)
  const chapterRepository = new DrizzleChapterRepository(db)
  const getVideoById = new GetVideoByIdUseCase({
    videoRepository: new DrizzleVideoRepository(db),
    videoCache: new RedisVideoCache(redis)
  })

  return [
    ...startChaptersWorkers({
      connection: redis,
      createVideoChapters: new CreateVideoChaptersUseCase({
        getVideoById,
        transcriptionRepository,
        chapterRepository,
        generateVideoChapters
      })
    })
  ]
}

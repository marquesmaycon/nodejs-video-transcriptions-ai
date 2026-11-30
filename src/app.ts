import Fastify, { type FastifyServerOptions } from "fastify"
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod"

import { DrizzleChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.drizzle.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import { CreateVideoChaptersHandler } from "#/modules/chapters/interfaces/http/handlers/create-video-chapters.handler.ts"
import { DeleteVideoChaptersHandler } from "#/modules/chapters/interfaces/http/handlers/delete-video-chapters.handler.ts"
import { ListVideoChaptersHandler } from "#/modules/chapters/interfaces/http/handlers/list-video-chapters.handler.ts"
import { videoChapterRoutes } from "#/modules/chapters/interfaces/http/routes.ts"
import { videoChapterService } from "#/modules/chapters/service.ts"
import { DrizzleTranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.drizzle.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import { CreateVideoTranscriptionHandler } from "#/modules/transcriptions/interfaces/http/handlers/create-video-transcription.handler.ts"
import { DeleteVideoTranscriptionHandler } from "#/modules/transcriptions/interfaces/http/handlers/delete-video-transcription.handler.ts"
import { GetVideoTranscriptionHandler } from "#/modules/transcriptions/interfaces/http/handlers/get-video-transcription.handler.ts"
import { videoTranscriptionRoutes } from "#/modules/transcriptions/interfaces/http/routes.ts"
import { videoTranscriptionService } from "#/modules/transcriptions/service.ts"
import { DrizzleVideoRepository } from "#/modules/videos/infrastructure/storage/repository.drizzle.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import { CreateVideoHandler } from "#/modules/videos/interfaces/http/handlers/create-video.handler.ts"
import { GetVideoByIdHandler } from "#/modules/videos/interfaces/http/handlers/get-video-by-id.handler.ts"
import { ListVideosHandler } from "#/modules/videos/interfaces/http/handlers/list-videos.handler.ts"
import { videoRoutes } from "#/modules/videos/interfaces/http/routes.ts"
import { authenticate } from "#/shared/auth/authenticate.ts"
import { db } from "#/shared/database/client.ts"
import { errorHandler } from "#/shared/errors/error-handler.ts"
import { registerSwagger } from "#/shared/http/swagger.ts"

/** Repositórios consumidos pelas rotas, sempre pelas interfaces. */
export type AppRepositories = {
  videoRepository: VideoRepository
  transcriptionRepository: TranscriptionRepository
  chapterRepository: ChapterRepository
}

/** Composition root: único ponto que conhece as implementações concretas dos repositórios. */
function createDefaultRepositories(): AppRepositories {
  return {
    videoRepository: new DrizzleVideoRepository(db),
    transcriptionRepository: new DrizzleTranscriptionRepository(db),
    chapterRepository: new DrizzleChapterRepository(db)
  }
}

/** Instancia os request handlers HTTP (um por rota), injetando repositórios e services. */
function createHandlers({ videoRepository, transcriptionRepository, chapterRepository }: AppRepositories) {
  return {
    videos: {
      listVideos: new ListVideosHandler(videoRepository),
      getVideoById: new GetVideoByIdHandler(videoRepository),
      createVideo: new CreateVideoHandler(videoRepository)
    },
    transcriptions: {
      getVideoTranscription: new GetVideoTranscriptionHandler({ videoRepository, transcriptionRepository }),
      createVideoTranscription: new CreateVideoTranscriptionHandler({
        videoRepository,
        transcriptionRepository,
        transcriptionService: videoTranscriptionService
      }),
      deleteVideoTranscription: new DeleteVideoTranscriptionHandler({ videoRepository, transcriptionRepository })
    },
    chapters: {
      listVideoChapters: new ListVideoChaptersHandler({ videoRepository, chapterRepository }),
      createVideoChapters: new CreateVideoChaptersHandler({
        videoRepository,
        transcriptionRepository,
        chapterRepository,
        chapterService: videoChapterService
      }),
      deleteVideoChapters: new DeleteVideoChaptersHandler({ videoRepository, chapterRepository })
    }
  }
}

/**
 * Monta a aplicação com plugins e rotas, sem iniciar o servidor HTTP.
 * Usado pelo `server.ts` e pelos testes (que sobem a app sem `listen` em porta fixa).
 * `repositories` permite substituir implementações (ex.: fakes em memória nos testes).
 */
export async function buildApp(options: FastifyServerOptions = {}, repositories: Partial<AppRepositories> = {}) {
  const app = Fastify(options).withTypeProvider<ZodTypeProvider>()
  const handlers = createHandlers({ ...createDefaultRepositories(), ...repositories })

  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)
  app.setErrorHandler(errorHandler)

  await registerSwagger(app)

  // Escopo encapsulado: a autenticação vale só para as rotas da API, não para a documentação
  await app.register(
    async (api) => {
      api.addHook("onRequest", authenticate)
      await api.register(videoRoutes, { prefix: "/v2", handlers: handlers.videos })
      await api.register(videoTranscriptionRoutes, { prefix: "/v2", handlers: handlers.transcriptions })
      await api.register(videoChapterRoutes, { prefix: "/v2", handlers: handlers.chapters })
    },
    { prefix: "/api" }
  )

  return app
}

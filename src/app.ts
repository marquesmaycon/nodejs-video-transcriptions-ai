import Fastify, { type FastifyServerOptions } from "fastify"
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod"

import { CreateVideoChaptersUseCase } from "#/modules/chapters/application/create-video-chapters.use-case.ts"
import { DeleteVideoChaptersUseCase } from "#/modules/chapters/application/delete-video-chapters.use-case.ts"
import { ListVideoChaptersUseCase } from "#/modules/chapters/application/list-video-chapters.use-case.ts"
import { runVideoChaptersWorkflow } from "#/modules/chapters/infrastructure/ai/workflow-runner.ts"
import { DrizzleChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.drizzle.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import { CreateVideoChaptersHandler } from "#/modules/chapters/interfaces/http/handlers/create-video-chapters.handler.ts"
import { DeleteVideoChaptersHandler } from "#/modules/chapters/interfaces/http/handlers/delete-video-chapters.handler.ts"
import { ListVideoChaptersHandler } from "#/modules/chapters/interfaces/http/handlers/list-video-chapters.handler.ts"
import { videoChapterRoutes } from "#/modules/chapters/interfaces/http/routes.ts"
import { CreateVideoTranscriptionUseCase } from "#/modules/transcriptions/application/create-video-transcription.use-case.ts"
import { DeleteVideoTranscriptionUseCase } from "#/modules/transcriptions/application/delete-video-transcription.use-case.ts"
import { GetVideoTranscriptionUseCase } from "#/modules/transcriptions/application/get-video-transcription.use-case.ts"
import { generateTranscription } from "#/modules/transcriptions/infrastructure/ai/transcription-generator.mastra.ts"
import { DrizzleTranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.drizzle.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import { CreateVideoTranscriptionHandler } from "#/modules/transcriptions/interfaces/http/handlers/create-video-transcription.handler.ts"
import { DeleteVideoTranscriptionHandler } from "#/modules/transcriptions/interfaces/http/handlers/delete-video-transcription.handler.ts"
import { GetVideoTranscriptionHandler } from "#/modules/transcriptions/interfaces/http/handlers/get-video-transcription.handler.ts"
import { videoTranscriptionRoutes } from "#/modules/transcriptions/interfaces/http/routes.ts"
import { CreateVideoUseCase } from "#/modules/videos/application/create-video.use-case.ts"
import { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"
import { ListVideosUseCase } from "#/modules/videos/application/list-videos.use-case.ts"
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

/**
 * Instancia os request handlers HTTP (um por rota), cada um com o seu use case (relação 1:1).
 * Os use cases recebem repositórios, geradores de IA (via ports) e, quando precisam, outros use cases.
 */
function createHandlers({ videoRepository, transcriptionRepository, chapterRepository }: AppRepositories) {
  const getVideoById = new GetVideoByIdUseCase(videoRepository)

  return {
    videos: {
      listVideos: new ListVideosHandler(new ListVideosUseCase(videoRepository)),
      getVideoById: new GetVideoByIdHandler(getVideoById),
      createVideo: new CreateVideoHandler(new CreateVideoUseCase(videoRepository))
    },
    transcriptions: {
      getVideoTranscription: new GetVideoTranscriptionHandler(
        new GetVideoTranscriptionUseCase({ getVideoById, transcriptionRepository })
      ),
      createVideoTranscription: new CreateVideoTranscriptionHandler(
        new CreateVideoTranscriptionUseCase({
          getVideoById,
          transcriptionRepository,
          generateTranscription
        })
      ),
      deleteVideoTranscription: new DeleteVideoTranscriptionHandler(
        new DeleteVideoTranscriptionUseCase({ getVideoById, transcriptionRepository })
      )
    },
    chapters: {
      listVideoChapters: new ListVideoChaptersHandler(
        new ListVideoChaptersUseCase({ getVideoById, chapterRepository })
      ),
      createVideoChapters: new CreateVideoChaptersHandler(
        new CreateVideoChaptersUseCase({
          getVideoById,
          transcriptionRepository,
          chapterRepository,
          generateVideoChapters: runVideoChaptersWorkflow
        })
      ),
      deleteVideoChapters: new DeleteVideoChaptersHandler(
        new DeleteVideoChaptersUseCase({ getVideoById, chapterRepository })
      )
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

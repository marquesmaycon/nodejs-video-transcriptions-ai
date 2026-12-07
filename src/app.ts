import Fastify, { type FastifyServerOptions } from "fastify"
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod"

import { env } from "#/env.ts"
import { CreateVideoChaptersUseCase } from "#/modules/chapters/application/create-video-chapters.use-case.ts"
import { DeleteVideoChaptersUseCase } from "#/modules/chapters/application/delete-video-chapters.use-case.ts"
import { ListVideoChaptersUseCase } from "#/modules/chapters/application/list-video-chapters.use-case.ts"
import { generateVideoChapters } from "#/modules/chapters/infrastructure/ai/chapters-generator.mastra.ts"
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
import { AuthenticateUseCase } from "#/modules/users/application/authenticate.use-case.ts"
import { RefreshSessionUseCase } from "#/modules/users/application/refresh-session.use-case.ts"
import { SignInUseCase } from "#/modules/users/application/sign-in.use-case.ts"
import { SignOutUseCase } from "#/modules/users/application/sign-out.use-case.ts"
import { SignUpUseCase } from "#/modules/users/application/sign-up.use-case.ts"
import { generateJwt } from "#/modules/users/infrastructure/auth/token-generator.jwt.ts"
import { verifyJwt } from "#/modules/users/infrastructure/auth/token-verifier.jwt.ts"
import { DrizzleUserRepository } from "#/modules/users/infrastructure/storage/repository.drizzle.ts"
import type { UserRepository } from "#/modules/users/infrastructure/storage/repository.ts"
import { RedisSessionRepository } from "#/modules/users/infrastructure/storage/session.repository.redis.ts"
import type { SessionRepository } from "#/modules/users/infrastructure/storage/session.repository.ts"
import { RefreshSessionHandler } from "#/modules/users/interfaces/http/handlers/refresh-session.handler.ts"
import { SignInHandler } from "#/modules/users/interfaces/http/handlers/sign-in.handler.ts"
import { SignOutHandler } from "#/modules/users/interfaces/http/handlers/sign-out.handler.ts"
import { SignUpHandler } from "#/modules/users/interfaces/http/handlers/sign-up.handler.ts"
import { AuthenticateHook } from "#/modules/users/interfaces/http/hooks/authenticate.hook.ts"
import { authorizeHook, requiredPermission } from "#/modules/users/interfaces/http/hooks/authorize.hook.ts"
import { authRoutes } from "#/modules/users/interfaces/http/routes.ts"
import { CreateVideoUseCase } from "#/modules/videos/application/create-video.use-case.ts"
import { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"
import { ListVideosUseCase } from "#/modules/videos/application/list-videos.use-case.ts"
import type { VideoProcessingScheduler } from "#/modules/videos/application/ports/video-processing-scheduler.ts"
import {
  createVideoProcessingQueue,
  createVideoProcessingScheduler,
  type VideoProcessingQueue
} from "#/modules/videos/infrastructure/queue/video-processing.queue.ts"
import { RedisVideoCache } from "#/modules/videos/infrastructure/storage/cache.redis.ts"
import type { VideoCache } from "#/modules/videos/infrastructure/storage/cache.ts"
import { DrizzleVideoRepository } from "#/modules/videos/infrastructure/storage/repository.drizzle.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import { CreateVideoHandler } from "#/modules/videos/interfaces/http/handlers/create-video.handler.ts"
import { GetVideoByIdHandler } from "#/modules/videos/interfaces/http/handlers/get-video-by-id.handler.ts"
import { ListVideosHandler } from "#/modules/videos/interfaces/http/handlers/list-videos.handler.ts"
import { videoRoutes } from "#/modules/videos/interfaces/http/routes.ts"
import { redis } from "#/shared/cache/client.ts"
import { db } from "#/shared/database/client.ts"
import { errorHandler } from "#/shared/errors/error-handler.ts"
import { forbiddenErrorResponses } from "#/shared/http/error.schema.ts"
import { BEARER_SECURITY, registerSwagger } from "#/shared/http/swagger.ts"

/** Repositórios (e caches e filas) consumidos pelas rotas, sempre pelas interfaces. */
export type AppRepositories = {
  videoRepository: VideoRepository
  videoCache: VideoCache
  scheduleVideoProcessing: VideoProcessingScheduler
  transcriptionRepository: TranscriptionRepository
  chapterRepository: ChapterRepository
  userRepository: UserRepository
  sessionRepository: SessionRepository
}

/** Composition root: único ponto que conhece as implementações concretas dos repositórios. */
function createDefaultRepositories(videoProcessingQueue: VideoProcessingQueue): AppRepositories {
  return {
    videoRepository: new DrizzleVideoRepository(db),
    videoCache: new RedisVideoCache(redis),
    scheduleVideoProcessing: createVideoProcessingScheduler(videoProcessingQueue),
    transcriptionRepository: new DrizzleTranscriptionRepository(db),
    chapterRepository: new DrizzleChapterRepository(db),
    userRepository: new DrizzleUserRepository(db),
    sessionRepository: new RedisSessionRepository(redis)
  }
}

/**
 * Instancia os request handlers HTTP (um por rota) e o hook de autenticação, cada um com o seu use case (relação 1:1).
 * Os use cases recebem repositórios, geradores de IA (via ports) e, quando precisam, outros use cases.
 */
function createHandlers({
  videoRepository,
  videoCache,
  scheduleVideoProcessing,
  transcriptionRepository,
  chapterRepository,
  userRepository,
  sessionRepository
}: AppRepositories) {
  const getVideoById = new GetVideoByIdUseCase({ videoRepository, videoCache })
  const sessionDeps = {
    userRepository,
    sessionRepository,
    generateToken: generateJwt,
    sessionExpiresInDays: env.REFRESH_TOKEN_EXPIRES_IN_DAYS
  }

  return {
    auth: {
      signUp: new SignUpHandler(new SignUpUseCase(userRepository)),
      signIn: new SignInHandler(new SignInUseCase(sessionDeps)),
      refreshSession: new RefreshSessionHandler(new RefreshSessionUseCase(sessionDeps)),
      signOut: new SignOutHandler(new SignOutUseCase(sessionRepository))
    },
    authenticate: new AuthenticateHook(
      new AuthenticateUseCase({ userRepository, sessionRepository, verifyToken: verifyJwt })
    ),
    videos: {
      listVideos: new ListVideosHandler(new ListVideosUseCase(videoRepository)),
      getVideoById: new GetVideoByIdHandler(getVideoById),
      createVideo: new CreateVideoHandler(new CreateVideoUseCase({ videoRepository, scheduleVideoProcessing }))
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
          generateVideoChapters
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
  // A API só enfileira: os jobs são consumidos pelo processo do worker (`worker.ts`)
  const videoProcessingQueue = createVideoProcessingQueue(redis)
  app.addHook("onClose", () => videoProcessingQueue.close())
  const handlers = createHandlers({ ...createDefaultRepositories(videoProcessingQueue), ...repositories })

  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)
  app.setErrorHandler(errorHandler)

  await registerSwagger(app)

  await app.register(
    async (api) => {
      // Rotas públicas: registradas fora do escopo que aplica o `AuthenticateHook`
      await api.register(authRoutes, { prefix: "/v2", handlers: handlers.auth })

      // Escopo encapsulado: autenticação e autorização valem só para estas rotas, não para as públicas nem para a documentação
      await api.register(async (privateApi) => {
        // Ordem importa: o `authorizeHook` lê o `request.user` preenchido pelo `AuthenticateHook`
        privateApi.addHook("onRequest", handlers.authenticate.handle)
        privateApi.addHook("onRequest", authorizeHook)
        // Marca as rotas privadas como protegidas por Bearer no documento OpenAPI e documenta o 403 das que exigem `write`
        privateApi.addHook("onRoute", (route) => {
          const requiresWrite = [route.method].flat().some((method) => requiredPermission(method) === "write")
          const response = route.schema?.response as Record<string, unknown> | undefined
          route.schema = {
            ...route.schema,
            security: BEARER_SECURITY,
            ...(requiresWrite && { response: { ...response, ...forbiddenErrorResponses } })
          }
        })
        await privateApi.register(videoRoutes, { prefix: "/v2", handlers: handlers.videos })
        await privateApi.register(videoTranscriptionRoutes, { prefix: "/v2", handlers: handlers.transcriptions })
        await privateApi.register(videoChapterRoutes, { prefix: "/v2", handlers: handlers.chapters })
      })
    },
    { prefix: "/api" }
  )

  return app
}

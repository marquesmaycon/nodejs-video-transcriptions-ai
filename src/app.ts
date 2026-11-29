import Fastify, { type FastifyServerOptions } from "fastify"
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod"

import { videoChapterRoutes } from "#/modules/chapters/chapter.routes.ts"
import { videoTranscriptionRoutes } from "#/modules/transcriptions/transcription.routes.ts"
import { videoRoutes } from "#/modules/videos/video.routes.ts"
import { authenticate } from "#/shared/auth/authenticate.ts"
import { errorHandler } from "#/shared/errors/error-handler.ts"
import { registerSwagger } from "#/shared/http/swagger.ts"

/**
 * Monta a aplicação com plugins e rotas, sem iniciar o servidor HTTP.
 * Usado pelo `server.ts` e pelos testes (que sobem a app sem `listen` em porta fixa).
 */
export async function buildApp(options: FastifyServerOptions = {}) {
  const app = Fastify(options).withTypeProvider<ZodTypeProvider>()

  app.setValidatorCompiler(validatorCompiler)
  app.setSerializerCompiler(serializerCompiler)
  app.setErrorHandler(errorHandler)

  await registerSwagger(app)

  // Escopo encapsulado: a autenticação vale só para as rotas da API, não para a documentação
  await app.register(
    async (api) => {
      api.addHook("onRequest", authenticate)
      await api.register(videoRoutes, { prefix: "/v2" })
      await api.register(videoTranscriptionRoutes, { prefix: "/v2" })
      await api.register(videoChapterRoutes, { prefix: "/v2" })
    },
    { prefix: "/api" }
  )

  return app
}

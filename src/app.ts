import Fastify, { type FastifyServerOptions } from "fastify"
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod"

import { errorHandler } from "#/errors/error-handler.ts"
import { authenticate } from "#/middlewares/authenticate.ts"
import { registerSwagger } from "#/plugins/swagger.ts"
import { videoV2Routes } from "#/routes/video.v2.routes.ts"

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
      await api.register(videoV2Routes, { prefix: "/v2" })
    },
    { prefix: "/api" }
  )

  return app
}

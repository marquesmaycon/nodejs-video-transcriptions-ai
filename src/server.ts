import Fastify from "fastify"
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod"

import { env } from "./env.ts"
import { errorHandler } from "./errors/error-handler.ts"
import { authenticate } from "./middlewares/authenticate.ts"
import { registerSwagger } from "./plugins/swagger.ts"
import { transcriptionRoutes } from "./routes/transcription.routes.ts"
import { transcriptionV2Routes } from "./routes/transcription.v2.routes.ts"

const app = Fastify({ logger: true }).withTypeProvider<ZodTypeProvider>()

app.setValidatorCompiler(validatorCompiler)
app.setSerializerCompiler(serializerCompiler)
app.setErrorHandler(errorHandler)

const start = async () => {
  try {
    await registerSwagger(app)

    // Escopo encapsulado: a autenticação vale só para as rotas da API, não para a documentação
    await app.register(
      async (api) => {
        api.addHook("onRequest", authenticate)
        await api.register(transcriptionRoutes, { prefix: "/v1" })
        await api.register(transcriptionV2Routes, { prefix: "/v2" })
      },
      { prefix: "/api" }
    )

    await app.listen({ port: env.PORT, host: "0.0.0.0" })
  } catch (error) {
    app.log.error(error)
    process.exit(1)
  }
}

start()

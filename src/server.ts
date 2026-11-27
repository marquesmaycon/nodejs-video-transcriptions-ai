import Fastify from "fastify"
import { serializerCompiler, validatorCompiler, type ZodTypeProvider } from "fastify-type-provider-zod"

import { errorHandler } from "./errors/error-handler.ts"
import { authenticate } from "./middlewares/authenticate.ts"
import { transcriptionRoutes } from "./routes/transcription.routes.ts"

const app = Fastify({ logger: true }).withTypeProvider<ZodTypeProvider>()

app.setValidatorCompiler(validatorCompiler)
app.setSerializerCompiler(serializerCompiler)
app.setErrorHandler(errorHandler)

app.addHook("onRequest", authenticate)

app.register(transcriptionRoutes)

const start = async () => {
  try {
    const port = Number(process.env.PORT) || 3000
    await app.listen({ port, host: "0.0.0.0" })
  } catch (error) {
    app.log.error(error)
    process.exit(1)
  }
}

start()

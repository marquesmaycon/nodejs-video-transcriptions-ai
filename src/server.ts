import { buildApp } from "./app.ts"
import { env } from "./env.ts"

const start = async () => {
  let app: Awaited<ReturnType<typeof buildApp>> | undefined

  try {
    app = await buildApp({ logger: true })
    await app.listen({ port: env.PORT, host: "0.0.0.0" })
  } catch (error) {
    if (app) app.log.error(error)
    else console.error(error)
    process.exit(1)
  }
}

start()

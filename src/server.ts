import { buildApp } from "#/app.ts"
import { env } from "#/env.ts"
import { redis } from "#/shared/cache/client.ts"
import { db } from "#/shared/database/client.ts"

type App = Awaited<ReturnType<typeof buildApp>>

let app: App | undefined
let shuttingDown = false

/**
 * Para de aceitar conexões e espera as requisições em andamento antes de fechar o banco e o Redis.
 * Sem isso, em container (Node como PID 1) o SIGTERM do deploy é ignorado e o processo acaba morto à força.
 */
async function shutdown(signal: string) {
  if (shuttingDown) return
  shuttingDown = true
  app?.log.info(`${signal} recebido: encerrando a API...`)

  try {
    // Dispara os hooks `onClose` (ex.: fechar a fila de processamento de vídeos)
    await app?.close()
    await db.$client.end()
    await redis.close()
    process.exit(0)
  } catch (error) {
    if (app) app.log.error(error)
    else console.error(error)
    process.exit(1)
  }
}

const start = async () => {
  try {
    app = await buildApp({ logger: true })
    await app.listen({ port: env.PORT, host: "0.0.0.0" })
  } catch (error) {
    if (app) app.log.error(error)
    else console.error(error)
    process.exit(1)
  }
}

process.on("SIGINT", () => void shutdown("SIGINT"))
process.on("SIGTERM", () => void shutdown("SIGTERM"))

start()

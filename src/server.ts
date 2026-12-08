import type { Worker } from "bullmq"

import { buildApp } from "#/app.ts"
import { env } from "#/env.ts"
import { buildWorkers } from "#/jobs.ts"
import { redis } from "#/shared/cache/client.ts"
import { db } from "#/shared/database/client.ts"

type App = Awaited<ReturnType<typeof buildApp>>

let app: App | undefined
// Só preenchido com RUN_WORKERS_IN_API: senão as filas são consumidas pelo processo do `worker.ts`
let workers: Worker[] = []
let shuttingDown = false

/**
 * Para de aceitar conexões e espera as requisições e os jobs em andamento antes de fechar o banco e o Redis.
 * Sem isso, em container (Node como PID 1) o SIGTERM do deploy é ignorado e o processo acaba morto à força.
 */
async function shutdown(signal: string) {
  if (shuttingDown) return
  shuttingDown = true
  app?.log.info(`${signal} recebido: encerrando a API...`)

  try {
    // Dispara os hooks `onClose` (ex.: fechar a fila de processamento de vídeos)
    await app?.close()
    // Antes do banco e do Redis: os jobs em andamento ainda dependem dos dois para terminar
    await Promise.all(workers.map((worker) => worker.close()))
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

    if (env.RUN_WORKERS_IN_API) {
      workers = buildWorkers()
      app.log.info(`Workers iniciados na API: ${workers.map((worker) => worker.name).join(", ")}.`)
    }
  } catch (error) {
    if (app) app.log.error(error)
    else console.error(error)
    process.exit(1)
  }
}

process.on("SIGINT", () => void shutdown("SIGINT"))
process.on("SIGTERM", () => void shutdown("SIGTERM"))

start()

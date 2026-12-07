import { buildWorkers } from "#/jobs.ts"
import { redis } from "#/shared/cache/client.ts"
import { db } from "#/shared/database/client.ts"

/** Processo separado da API: consome as filas e roda as gerações com IA fora do ciclo das requisições. */
const workers = buildWorkers()
console.info(`Workers iniciados: ${workers.map((worker) => worker.name).join(", ")}.`)

let shuttingDown = false

/** Termina os jobs em andamento antes de fechar as conexões, para nenhum ficar pela metade. */
async function shutdown(signal: string) {
  if (shuttingDown) return
  shuttingDown = true
  console.info(`${signal} recebido: encerrando os workers...`)

  try {
    await Promise.all(workers.map((worker) => worker.close()))
    await db.$client.end()
    await redis.close()
    process.exit(0)
  } catch (error) {
    console.error(error)
    process.exit(1)
  }
}

process.on("SIGINT", () => void shutdown("SIGINT"))
process.on("SIGTERM", () => void shutdown("SIGTERM"))

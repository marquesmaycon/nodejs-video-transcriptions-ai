import { createVideoProcessingQueue } from "#/modules/videos/infrastructure/queue/video-processing.queue.ts"
import { redis } from "#/shared/cache/client.ts"

/**
 * Fila de processamento de vídeos para os testes inspecionarem os jobs enfileirados pela API.
 * Fica no mesmo banco lógico do Redis dos testes, então o `resetCache` (FLUSHDB) também a esvazia.
 */
export const videoProcessingQueue = createVideoProcessingQueue(redis)

/** Jobs ainda não consumidos (nos testes da API não há worker rodando). */
export async function listWaitingVideoJobs() {
  return videoProcessingQueue.getJobs(["waiting"])
}

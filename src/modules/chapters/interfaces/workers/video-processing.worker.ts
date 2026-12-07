import { Worker } from "bullmq"

import type { ProcessVideoJobHandler } from "#/modules/chapters/interfaces/workers/process-video.job-handler.ts"
import {
  VIDEO_PROCESSING_QUEUE,
  type VideoProcessingJobData
} from "#/modules/videos/infrastructure/queue/video-processing.queue.ts"
import type { RedisClient } from "#/shared/cache/client.ts"

/** Quantos vídeos cada worker processa ao mesmo tempo (cada um faz chamadas longas ao Gemini). */
const CONCURRENCY = 2

/** Worker que consome a fila de processamento de vídeos, delegando cada job ao handler. */
export function createVideoProcessingWorker(connection: RedisClient, handler: ProcessVideoJobHandler) {
  const worker = new Worker<VideoProcessingJobData>(VIDEO_PROCESSING_QUEUE, handler.handle, {
    connection,
    concurrency: CONCURRENCY
  })

  worker.on("completed", (job) => console.info(`Vídeo ${job.data.videoId} processado (job ${job.id}).`))
  worker.on("failed", (job, error) => {
    console.error(
      `Falha ao processar o vídeo ${job?.data.videoId} (job ${job?.id}, tentativa ${job?.attemptsMade}):`,
      error
    )
  })
  // Sem um listener de `error`, uma queda de conexão derruba o processo
  worker.on("error", (error) => console.error("Erro no worker de processamento de vídeos:", error))

  return worker
}

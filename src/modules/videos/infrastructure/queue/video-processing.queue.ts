import { Queue } from "bullmq"

import type { VideoProcessingScheduler } from "#/modules/videos/application/ports/video-processing-scheduler.ts"
import type { RedisClient } from "#/shared/cache/client.ts"

/** Nome da fila no Redis, compartilhado entre quem enfileira (API) e quem consome (worker). */
export const VIDEO_PROCESSING_QUEUE = "video-processing"
export const PROCESS_VIDEO_JOB = "process-video"

export type VideoProcessingJobData = { videoId: string }

/**
 * Fila do processamento de vídeos. Recebe o client do Redis já conectado: o BullMQ o compartilha
 * (não o fecha no `queue.close()`) e só cria conexões próprias nos workers, para os comandos bloqueantes.
 */
export function createVideoProcessingQueue(connection: RedisClient) {
  return new Queue<VideoProcessingJobData>(VIDEO_PROCESSING_QUEUE, {
    connection,
    defaultJobOptions: {
      // Falhas da IA costumam ser transitórias: retenta com espera crescente (10s, 20s)
      attempts: 3,
      backoff: { type: "exponential", delay: 10_000 },
      // Mantém o histórico por um tempo para inspeção, sem deixar o Redis crescer sem limite
      removeOnComplete: { age: 24 * 60 * 60 },
      removeOnFail: { age: 7 * 24 * 60 * 60 }
    }
  })
}

export type VideoProcessingQueue = ReturnType<typeof createVideoProcessingQueue>

/** Implementa o `VideoProcessingScheduler` enfileirando o job sem esperar a confirmação do Redis. */
export function createVideoProcessingScheduler(queue: VideoProcessingQueue): VideoProcessingScheduler {
  return (videoId) => {
    // Uma falha aqui não desfaz o cadastro: a transcrição e os capítulos ainda podem ser gerados pelos POSTs deles
    queue.add(PROCESS_VIDEO_JOB, { videoId }).catch((error) => {
      console.error(`Falha ao enfileirar o processamento do vídeo ${videoId}:`, error)
    })
  }
}

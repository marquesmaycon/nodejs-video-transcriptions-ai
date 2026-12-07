import { type Job, UnrecoverableError } from "bullmq"

import { CreateVideoChaptersDTO } from "#/modules/chapters/application/dto/create-video-chapters.dto.ts"
import type { ReturnChapterDTO } from "#/modules/chapters/application/dto/return-chapter.dto.ts"
import type { VideoProcessingJobData } from "#/modules/videos/infrastructure/queue/video-processing.queue.ts"
import type { UseCase } from "#/shared/application/use-case.ts"
import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"

/**
 * Consome os jobs da fila de processamento de vídeos. Gerar os capítulos garante antes a transcrição
 * (o workflow a salva primeiro), então um único use case deixa as duas leituras prontas.
 */
export class ProcessVideoJobHandler {
  private readonly createVideoChapters: UseCase<CreateVideoChaptersDTO, ReturnChapterDTO[]>

  constructor(createVideoChapters: UseCase<CreateVideoChaptersDTO, ReturnChapterDTO[]>) {
    this.createVideoChapters = createVideoChapters
  }

  handle = async (job: Job<VideoProcessingJobData>): Promise<void> => {
    try {
      await this.createVideoChapters.execute(new CreateVideoChaptersDTO({ videoId: job.data.videoId }))
    } catch (error) {
      // Capítulos já salvos (retentativa ou `POST /chapters` concorrente): o trabalho já está feito
      if (error instanceof EntityAlreadyExistsException) return
      // O vídeo não existe mais: retentar não adianta
      if (error instanceof EntityNotFoundException) throw new UnrecoverableError(error.message)
      throw error
    }
  }
}

import type { CreateVideoDTO } from "#/modules/videos/application/dto/create-video.dto.ts"
import { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import type { VideoProcessingScheduler } from "#/modules/videos/application/ports/video-processing-scheduler.ts"
import { Video } from "#/modules/videos/domain/video.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type CreateVideoDependencies = {
  videoRepository: VideoRepository
  scheduleVideoProcessing: VideoProcessingScheduler
}

/** Cadastra um vídeo a partir da URL e agenda a geração da transcrição e dos capítulos em background. */
export class CreateVideoUseCase implements UseCase<CreateVideoDTO, ReturnVideoDTO> {
  private readonly deps: CreateVideoDependencies

  constructor(deps: CreateVideoDependencies) {
    this.deps = deps
  }

  async execute({ url }: CreateVideoDTO): Promise<ReturnVideoDTO> {
    const video = await this.deps.videoRepository.create(Video.create({ url }))
    // Fire and forget: a resposta não espera a IA; até o job terminar, as leituras respondem 404 / lista vazia
    this.deps.scheduleVideoProcessing(video.id)
    return ReturnVideoDTO.fromEntity(video)
  }
}

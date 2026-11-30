import type { CreateVideoDTO } from "#/modules/videos/application/dto/create-video.dto.ts"
import { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import { Video } from "#/modules/videos/domain/video.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

/** Cadastra um vídeo a partir da URL. */
export class CreateVideoUseCase implements UseCase<CreateVideoDTO, ReturnVideoDTO> {
  private readonly videoRepository: VideoRepository

  constructor(videoRepository: VideoRepository) {
    this.videoRepository = videoRepository
  }

  async execute({ url }: CreateVideoDTO): Promise<ReturnVideoDTO> {
    const video = await this.videoRepository.create(Video.create({ url }))
    return ReturnVideoDTO.fromEntity(video)
  }
}

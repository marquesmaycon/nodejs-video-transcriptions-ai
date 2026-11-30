import type { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import { VideoNotFoundError } from "#/modules/videos/application/exceptions.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

/** Busca o vídeo pelo id ou lança `VideoNotFoundError`. */
export class GetVideoByIdUseCase implements UseCase<GetVideoByIdDTO, ReturnVideoDTO> {
  private readonly videoRepository: VideoRepository

  constructor(videoRepository: VideoRepository) {
    this.videoRepository = videoRepository
  }

  async execute({ videoId }: GetVideoByIdDTO): Promise<ReturnVideoDTO> {
    const video = await this.videoRepository.findById(videoId)
    if (!video) throw new VideoNotFoundError()
    return ReturnVideoDTO.fromEntity(video)
  }
}

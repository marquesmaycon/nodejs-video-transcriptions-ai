import { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

/** Lista os vídeos, do mais recente para o mais antigo. */
export class ListVideosUseCase implements UseCase<void, ReturnVideoDTO[]> {
  private readonly videoRepository: VideoRepository

  constructor(videoRepository: VideoRepository) {
    this.videoRepository = videoRepository
  }

  async execute(): Promise<ReturnVideoDTO[]> {
    const videos = await this.videoRepository.list()
    return videos.map(ReturnVideoDTO.fromEntity)
  }
}

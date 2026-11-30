import type { Video } from "#/modules/videos/domain/video.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"

/** Lista os vídeos, do mais recente para o mais antigo. */
export class ListVideosUseCase {
  private readonly videoRepository: VideoRepository

  constructor(videoRepository: VideoRepository) {
    this.videoRepository = videoRepository
  }

  execute(): Promise<Video[]> {
    return this.videoRepository.list()
  }
}

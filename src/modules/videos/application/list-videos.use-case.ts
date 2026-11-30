import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import type { Video } from "#/modules/videos/infrastructure/storage/table.ts"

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

import type { Video } from "#/modules/videos/domain/video.ts"
import { VideoNotFoundError } from "#/modules/videos/errors.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"

export type GetVideoByIdInput = { videoId: string }

/** Busca o vídeo pelo id ou lança `VideoNotFoundError`. */
export class GetVideoByIdUseCase {
  private readonly videoRepository: VideoRepository

  constructor(videoRepository: VideoRepository) {
    this.videoRepository = videoRepository
  }

  async execute({ videoId }: GetVideoByIdInput): Promise<Video> {
    const video = await this.videoRepository.findById(videoId)
    if (!video) throw new VideoNotFoundError()
    return video
  }
}

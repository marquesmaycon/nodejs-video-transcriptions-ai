import { Video } from "#/modules/videos/domain/video.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"

export type CreateVideoInput = { url: string }

/** Cadastra um vídeo a partir da URL. */
export class CreateVideoUseCase {
  private readonly videoRepository: VideoRepository

  constructor(videoRepository: VideoRepository) {
    this.videoRepository = videoRepository
  }

  execute({ url }: CreateVideoInput): Promise<Video> {
    return this.videoRepository.create(Video.create({ url }))
  }
}

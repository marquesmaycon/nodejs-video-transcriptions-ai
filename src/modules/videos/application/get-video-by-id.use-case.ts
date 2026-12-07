import type { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import { VideoNotFoundError } from "#/modules/videos/application/exceptions.ts"
import type { VideoCache } from "#/modules/videos/infrastructure/storage/cache.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type GetVideoByIdDependencies = {
  videoRepository: VideoRepository
  videoCache: VideoCache
}

/**
 * Busca o vídeo pelo id ou lança `VideoNotFoundError`.
 * Lê primeiro do cache; se não estiver lá, busca no banco e grava no cache para as próximas leituras.
 */
export class GetVideoByIdUseCase implements UseCase<GetVideoByIdDTO, ReturnVideoDTO> {
  private readonly deps: GetVideoByIdDependencies

  constructor(deps: GetVideoByIdDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: GetVideoByIdDTO): Promise<ReturnVideoDTO> {
    const cached = await this.deps.videoCache.get(videoId)
    if (cached) return ReturnVideoDTO.fromEntity(cached)

    const video = await this.deps.videoRepository.findById(videoId)
    if (!video) throw new VideoNotFoundError()

    await this.deps.videoCache.set(video)
    return ReturnVideoDTO.fromEntity(video)
  }
}

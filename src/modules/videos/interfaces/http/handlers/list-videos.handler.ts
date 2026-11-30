import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import type { listVideosSchema } from "#/modules/videos/interfaces/http/route-schemas.ts"
import { toVideo } from "#/modules/videos/mapper.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class ListVideosHandler {
  private readonly videoRepository: VideoRepository

  constructor(videoRepository: VideoRepository) {
    this.videoRepository = videoRepository
  }

  handle: ZodRouteHandler<typeof listVideosSchema> = async (_request, reply) => {
    const result = await this.videoRepository.list()

    return reply.code(200).send(result.map(toVideo))
  }
}

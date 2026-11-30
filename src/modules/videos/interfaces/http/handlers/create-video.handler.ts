import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import type { createVideoSchema } from "#/modules/videos/interfaces/http/route-schemas.ts"
import { toVideo } from "#/modules/videos/mapper.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class CreateVideoHandler {
  private readonly videoRepository: VideoRepository

  constructor(videoRepository: VideoRepository) {
    this.videoRepository = videoRepository
  }

  handle: ZodRouteHandler<typeof createVideoSchema> = async (request, reply) => {
    const video = await this.videoRepository.create(request.body.url)

    return reply.code(201).send(toVideo(video))
  }
}

import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import type { getVideoSchema } from "#/modules/videos/interfaces/http/route-schemas.ts"
import { toVideo } from "#/modules/videos/mapper.ts"
import { findVideoOrFail } from "#/modules/videos/service.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class GetVideoByIdHandler {
  private readonly videoRepository: VideoRepository

  constructor(videoRepository: VideoRepository) {
    this.videoRepository = videoRepository
  }

  handle: ZodRouteHandler<typeof getVideoSchema> = async (request, reply) => {
    const video = await findVideoOrFail(this.videoRepository, request.params.id)

    return reply.code(200).send(toVideo(video))
  }
}

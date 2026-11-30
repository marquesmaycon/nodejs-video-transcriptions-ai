import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import type { listVideoChaptersSchema } from "#/modules/chapters/interfaces/http/route-schemas.ts"
import { toVideoChapter } from "#/modules/chapters/mapper.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import { findVideoOrFail } from "#/modules/videos/service.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export type ListVideoChaptersHandlerDependencies = {
  videoRepository: VideoRepository
  chapterRepository: ChapterRepository
}

export class ListVideoChaptersHandler {
  private readonly deps: ListVideoChaptersHandlerDependencies

  constructor(deps: ListVideoChaptersHandlerDependencies) {
    this.deps = deps
  }

  handle: ZodRouteHandler<typeof listVideoChaptersSchema> = async (request, reply) => {
    const video = await findVideoOrFail(this.deps.videoRepository, request.params.id)

    const chapters = await this.deps.chapterRepository.listByVideoId(video.id)

    return reply.code(200).send(chapters.map(toVideoChapter))
  }
}

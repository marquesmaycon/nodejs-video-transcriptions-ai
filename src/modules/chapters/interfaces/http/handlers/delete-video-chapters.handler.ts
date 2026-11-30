import { chaptersNotFoundResponse } from "#/modules/chapters/errors.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import type { deleteVideoChaptersSchema } from "#/modules/chapters/interfaces/http/route-schemas.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import { findVideoOrFail } from "#/modules/videos/service.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export type DeleteVideoChaptersHandlerDependencies = {
  videoRepository: VideoRepository
  chapterRepository: ChapterRepository
}

export class DeleteVideoChaptersHandler {
  private readonly deps: DeleteVideoChaptersHandlerDependencies

  constructor(deps: DeleteVideoChaptersHandlerDependencies) {
    this.deps = deps
  }

  handle: ZodRouteHandler<typeof deleteVideoChaptersSchema> = async (request, reply) => {
    const video = await findVideoOrFail(this.deps.videoRepository, request.params.id)

    const deleted = await this.deps.chapterRepository.deleteByVideoId(video.id)
    if (!deleted) return reply.code(404).send(chaptersNotFoundResponse)

    return reply.code(204).send(null)
  }
}

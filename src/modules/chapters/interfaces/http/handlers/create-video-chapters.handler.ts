import { chaptersAlreadyExistResponse } from "#/modules/chapters/errors.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import type { createVideoChaptersSchema } from "#/modules/chapters/interfaces/http/route-schemas.ts"
import { toVideoChapter } from "#/modules/chapters/mapper.ts"
import type { videoChapterService } from "#/modules/chapters/service.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import { findVideoOrFail } from "#/modules/videos/service.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export type CreateVideoChaptersHandlerDependencies = {
  videoRepository: VideoRepository
  transcriptionRepository: TranscriptionRepository
  chapterRepository: ChapterRepository
  chapterService: Pick<typeof videoChapterService, "generateForVideo">
}

export class CreateVideoChaptersHandler {
  private readonly deps: CreateVideoChaptersHandlerDependencies

  constructor(deps: CreateVideoChaptersHandlerDependencies) {
    this.deps = deps
  }

  handle: ZodRouteHandler<typeof createVideoChaptersSchema> = async (request, reply) => {
    const { videoRepository, transcriptionRepository, chapterRepository, chapterService } = this.deps
    const video = await findVideoOrFail(videoRepository, request.params.id)

    // Verifica antes de chamar a IA para não gastar uma geração à toa.
    // Requisições concorrentes ainda são barradas pela constraint UNIQUE (vira 409 no error handler).
    const existing = await chapterRepository.listByVideoId(video.id)
    if (existing.length > 0) {
      return reply.code(409).send(chaptersAlreadyExistResponse)
    }

    const chapters = await chapterService.generateForVideo(video, { transcriptionRepository, chapterRepository })

    return reply.code(201).send(chapters.map(toVideoChapter))
  }
}

import { transcriptionNotFoundResponse } from "#/modules/transcriptions/errors.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import type { deleteVideoTranscriptionSchema } from "#/modules/transcriptions/interfaces/http/route-schemas.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import { findVideoOrFail } from "#/modules/videos/service.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export type DeleteVideoTranscriptionHandlerDependencies = {
  videoRepository: VideoRepository
  transcriptionRepository: TranscriptionRepository
}

export class DeleteVideoTranscriptionHandler {
  private readonly deps: DeleteVideoTranscriptionHandlerDependencies

  constructor(deps: DeleteVideoTranscriptionHandlerDependencies) {
    this.deps = deps
  }

  handle: ZodRouteHandler<typeof deleteVideoTranscriptionSchema> = async (request, reply) => {
    const video = await findVideoOrFail(this.deps.videoRepository, request.params.id)

    const deleted = await this.deps.transcriptionRepository.deleteByVideoId(video.id)
    if (!deleted) return reply.code(404).send(transcriptionNotFoundResponse)

    return reply.code(204).send(null)
  }
}

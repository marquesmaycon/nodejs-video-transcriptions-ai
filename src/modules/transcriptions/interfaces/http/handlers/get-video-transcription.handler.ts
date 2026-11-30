import { transcriptionNotFoundResponse } from "#/modules/transcriptions/errors.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import type { getVideoTranscriptionSchema } from "#/modules/transcriptions/interfaces/http/route-schemas.ts"
import { toVideoTranscription } from "#/modules/transcriptions/mapper.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import { findVideoOrFail } from "#/modules/videos/service.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export type GetVideoTranscriptionHandlerDependencies = {
  videoRepository: VideoRepository
  transcriptionRepository: TranscriptionRepository
}

export class GetVideoTranscriptionHandler {
  private readonly deps: GetVideoTranscriptionHandlerDependencies

  constructor(deps: GetVideoTranscriptionHandlerDependencies) {
    this.deps = deps
  }

  handle: ZodRouteHandler<typeof getVideoTranscriptionSchema> = async (request, reply) => {
    const video = await findVideoOrFail(this.deps.videoRepository, request.params.id)

    const transcription = await this.deps.transcriptionRepository.findByVideoId(video.id)
    if (!transcription) return reply.code(404).send(transcriptionNotFoundResponse)

    return reply.code(200).send(toVideoTranscription(transcription))
  }
}

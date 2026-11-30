import { transcriptionAlreadyExistsResponse } from "#/modules/transcriptions/errors.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import type { createVideoTranscriptionSchema } from "#/modules/transcriptions/interfaces/http/route-schemas.ts"
import { toVideoTranscription } from "#/modules/transcriptions/mapper.ts"
import type { videoTranscriptionService } from "#/modules/transcriptions/service.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import { findVideoOrFail } from "#/modules/videos/service.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export type CreateVideoTranscriptionHandlerDependencies = {
  videoRepository: VideoRepository
  transcriptionRepository: TranscriptionRepository
  transcriptionService: Pick<typeof videoTranscriptionService, "generate">
}

export class CreateVideoTranscriptionHandler {
  private readonly deps: CreateVideoTranscriptionHandlerDependencies

  constructor(deps: CreateVideoTranscriptionHandlerDependencies) {
    this.deps = deps
  }

  handle: ZodRouteHandler<typeof createVideoTranscriptionSchema> = async (request, reply) => {
    const video = await findVideoOrFail(this.deps.videoRepository, request.params.id)

    // Verifica antes de chamar a IA para não gastar uma geração à toa.
    // Requisições concorrentes ainda são barradas pela constraint UNIQUE (vira 409 no error handler).
    if (await this.deps.transcriptionRepository.findByVideoId(video.id)) {
      return reply.code(409).send(transcriptionAlreadyExistsResponse)
    }

    const generated = await this.deps.transcriptionService.generate(video.video_url)
    const transcription = await this.deps.transcriptionRepository.create(video.id, generated)

    return reply.code(201).send(toVideoTranscription(transcription))
  }
}

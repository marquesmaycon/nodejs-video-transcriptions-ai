import type { CreateVideoTranscriptionUseCase } from "#/modules/transcriptions/application/create-video-transcription.use-case.ts"
import type { createVideoTranscriptionSchema } from "#/modules/transcriptions/interfaces/http/route-schemas.ts"
import { toVideoTranscription } from "#/modules/transcriptions/mapper.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class CreateVideoTranscriptionHandler {
  private readonly useCase: CreateVideoTranscriptionUseCase

  constructor(useCase: CreateVideoTranscriptionUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof createVideoTranscriptionSchema> = async (request, reply) => {
    const transcription = await this.useCase.execute({ videoId: request.params.id })

    return reply.code(201).send(toVideoTranscription(transcription))
  }
}

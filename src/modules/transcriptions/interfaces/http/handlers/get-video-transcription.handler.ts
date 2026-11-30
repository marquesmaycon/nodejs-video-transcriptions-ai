import { GetVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/get-video-transcription.dto.ts"
import type { GetVideoTranscriptionUseCase } from "#/modules/transcriptions/application/get-video-transcription.use-case.ts"
import { toVideoTranscription } from "#/modules/transcriptions/interfaces/http/mapper.ts"
import type { getVideoTranscriptionSchema } from "#/modules/transcriptions/interfaces/http/schemas/route-schemas.ts"
import { notFoundResponse } from "#/shared/errors/error-responses.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class GetVideoTranscriptionHandler {
  private readonly useCase: GetVideoTranscriptionUseCase

  constructor(useCase: GetVideoTranscriptionUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof getVideoTranscriptionSchema> = async (request, reply) => {
    try {
      const transcription = await this.useCase.execute(new GetVideoTranscriptionDTO({ videoId: request.params.id }))

      return reply.code(200).send(toVideoTranscription(transcription))
    } catch (error) {
      if (error instanceof EntityNotFoundException) {
        return reply.code(404).send(notFoundResponse(error.message))
      }
      throw error
    }
  }
}

import type { DeleteVideoTranscriptionUseCase } from "#/modules/transcriptions/application/delete-video-transcription.use-case.ts"
import { DeleteVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/delete-video-transcription.dto.ts"
import type { deleteVideoTranscriptionSchema } from "#/modules/transcriptions/interfaces/http/schemas/route-schemas.ts"
import { notFoundResponse } from "#/shared/errors/error-responses.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class DeleteVideoTranscriptionHandler {
  private readonly useCase: DeleteVideoTranscriptionUseCase

  constructor(useCase: DeleteVideoTranscriptionUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof deleteVideoTranscriptionSchema> = async (request, reply) => {
    try {
      await this.useCase.execute(new DeleteVideoTranscriptionDTO({ videoId: request.params.id }))

      return reply.code(204).send(null)
    } catch (error) {
      if (error instanceof EntityNotFoundException) {
        return reply.code(404).send(notFoundResponse(error.message))
      }
      throw error
    }
  }
}

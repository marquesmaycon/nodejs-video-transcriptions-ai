import type { CreateVideoTranscriptionUseCase } from "#/modules/transcriptions/application/create-video-transcription.use-case.ts"
import { CreateVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/create-video-transcription.dto.ts"
import type { createVideoTranscriptionSchema } from "#/modules/transcriptions/interfaces/http/schemas/route-schemas.ts"
import { conflictResponse, notFoundResponse } from "#/shared/errors/error-responses.ts"
import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class CreateVideoTranscriptionHandler {
  private readonly useCase: CreateVideoTranscriptionUseCase

  constructor(useCase: CreateVideoTranscriptionUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof createVideoTranscriptionSchema> = async (request, reply) => {
    try {
      const transcription = await this.useCase.execute(new CreateVideoTranscriptionDTO({ videoId: request.params.id }))

      return reply.code(201).send({
        id: transcription.id,
        video_id: transcription.videoId,
        content: transcription.content,
        segments:
          transcription.segments?.map((segment) => ({ start_seconds: segment.startSeconds, text: segment.text })) ??
          null,
        created_at: transcription.createdAt,
        updated_at: transcription.updatedAt
      })
    } catch (error) {
      if (error instanceof EntityNotFoundException) {
        return reply.code(404).send(notFoundResponse(error.message))
      }
      if (error instanceof EntityAlreadyExistsException) {
        return reply.code(409).send(conflictResponse(error.message))
      }
      throw error
    }
  }
}

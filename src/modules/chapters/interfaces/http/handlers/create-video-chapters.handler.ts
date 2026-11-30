import type { CreateVideoChaptersUseCase } from "#/modules/chapters/application/create-video-chapters.use-case.ts"
import { CreateVideoChaptersDTO } from "#/modules/chapters/application/dto/create-video-chapters.dto.ts"
import { timestampService } from "#/modules/chapters/domain/services/timestamp.ts"
import type { createVideoChaptersSchema } from "#/modules/chapters/interfaces/http/schemas/route-schemas.ts"
import { conflictResponse, notFoundResponse } from "#/shared/errors/error-responses.ts"
import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class CreateVideoChaptersHandler {
  private readonly useCase: CreateVideoChaptersUseCase

  constructor(useCase: CreateVideoChaptersUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof createVideoChaptersSchema> = async (request, reply) => {
    try {
      const chapters = await this.useCase.execute(new CreateVideoChaptersDTO({ videoId: request.params.id }))

      return reply.code(201).send(
        chapters.map((chapter) => ({
          id: chapter.id,
          video_id: chapter.videoId,
          position: chapter.position,
          title: chapter.title,
          summary: chapter.summary,
          start_seconds: chapter.startSeconds,
          start_time: timestampService.format(chapter.startSeconds),
          created_at: chapter.createdAt,
          updated_at: chapter.updatedAt
        }))
      )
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

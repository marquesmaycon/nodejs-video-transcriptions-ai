import { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import type { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"
import type { getVideoByIdSchema } from "#/modules/videos/interfaces/http/schemas/route-schemas.ts"
import { notFoundResponse } from "#/shared/errors/error-responses.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class GetVideoByIdHandler {
  private readonly useCase: GetVideoByIdUseCase

  constructor(useCase: GetVideoByIdUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof getVideoByIdSchema> = async (request, reply) => {
    try {
      const video = await this.useCase.execute(new GetVideoByIdDTO({ videoId: request.params.id }))

      return reply.code(200).send({
        id: video.id,
        video_url: video.url,
        video_id: video.externalId,
        created_at: video.createdAt,
        updated_at: video.updatedAt
      })
    } catch (error) {
      if (error instanceof EntityNotFoundException) {
        return reply.code(404).send(notFoundResponse(error.message))
      }
      throw error
    }
  }
}

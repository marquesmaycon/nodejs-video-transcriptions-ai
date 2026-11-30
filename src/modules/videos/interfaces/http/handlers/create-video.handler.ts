import type { CreateVideoUseCase } from "#/modules/videos/application/create-video.use-case.ts"
import { CreateVideoDTO } from "#/modules/videos/application/dto/create-video.dto.ts"
import type { createVideoSchema } from "#/modules/videos/interfaces/http/schemas/route-schemas.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class CreateVideoHandler {
  private readonly useCase: CreateVideoUseCase

  constructor(useCase: CreateVideoUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof createVideoSchema> = async (request, reply) => {
    const video = await this.useCase.execute(new CreateVideoDTO({ url: request.body.url }))

    return reply.code(201).send({
      id: video.id,
      video_url: video.url,
      video_id: video.externalId,
      created_at: video.createdAt,
      updated_at: video.updatedAt
    })
  }
}

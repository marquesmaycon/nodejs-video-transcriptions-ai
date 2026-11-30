import type { CreateVideoUseCase } from "#/modules/videos/application/create-video.use-case.ts"
import { CreateVideoDTO } from "#/modules/videos/application/dto/create-video.dto.ts"
import { toVideo } from "#/modules/videos/interfaces/http/mapper.ts"
import type { createVideoSchema } from "#/modules/videos/interfaces/http/schemas/route-schemas.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class CreateVideoHandler {
  private readonly useCase: CreateVideoUseCase

  constructor(useCase: CreateVideoUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof createVideoSchema> = async (request, reply) => {
    const video = await this.useCase.execute(new CreateVideoDTO({ url: request.body.url }))

    return reply.code(201).send(toVideo(video))
  }
}

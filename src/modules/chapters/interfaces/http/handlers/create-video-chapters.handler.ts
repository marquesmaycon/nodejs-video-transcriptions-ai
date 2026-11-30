import type { CreateVideoChaptersUseCase } from "#/modules/chapters/application/create-video-chapters.use-case.ts"
import type { createVideoChaptersSchema } from "#/modules/chapters/interfaces/http/route-schemas.ts"
import { toVideoChapter } from "#/modules/chapters/mapper.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class CreateVideoChaptersHandler {
  private readonly useCase: CreateVideoChaptersUseCase

  constructor(useCase: CreateVideoChaptersUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof createVideoChaptersSchema> = async (request, reply) => {
    const chapters = await this.useCase.execute({ videoId: request.params.id })

    return reply.code(201).send(chapters.map(toVideoChapter))
  }
}

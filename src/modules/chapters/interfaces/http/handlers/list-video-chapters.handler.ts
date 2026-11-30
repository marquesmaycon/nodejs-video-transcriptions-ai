import type { ListVideoChaptersUseCase } from "#/modules/chapters/application/list-video-chapters.use-case.ts"
import type { listVideoChaptersSchema } from "#/modules/chapters/interfaces/http/route-schemas.ts"
import { toVideoChapter } from "#/modules/chapters/mapper.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class ListVideoChaptersHandler {
  private readonly useCase: ListVideoChaptersUseCase

  constructor(useCase: ListVideoChaptersUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof listVideoChaptersSchema> = async (request, reply) => {
    const chapters = await this.useCase.execute({ videoId: request.params.id })

    return reply.code(200).send(chapters.map(toVideoChapter))
  }
}

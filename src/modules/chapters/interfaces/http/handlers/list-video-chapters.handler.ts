import { ListVideoChaptersDTO } from "#/modules/chapters/application/dto/list-video-chapters.dto.ts"
import type { ListVideoChaptersUseCase } from "#/modules/chapters/application/list-video-chapters.use-case.ts"
import { toVideoChapter } from "#/modules/chapters/interfaces/http/mapper.ts"
import type { listVideoChaptersSchema } from "#/modules/chapters/interfaces/http/schemas/route-schemas.ts"
import { notFoundResponse } from "#/shared/errors/error-responses.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class ListVideoChaptersHandler {
  private readonly useCase: ListVideoChaptersUseCase

  constructor(useCase: ListVideoChaptersUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof listVideoChaptersSchema> = async (request, reply) => {
    try {
      const chapters = await this.useCase.execute(new ListVideoChaptersDTO({ videoId: request.params.id }))

      return reply.code(200).send(chapters.map(toVideoChapter))
    } catch (error) {
      if (error instanceof EntityNotFoundException) {
        return reply.code(404).send(notFoundResponse(error.message))
      }
      throw error
    }
  }
}

import type { DeleteVideoChaptersUseCase } from "#/modules/chapters/application/delete-video-chapters.use-case.ts"
import { DeleteVideoChaptersDTO } from "#/modules/chapters/application/dto/delete-video-chapters.dto.ts"
import type { deleteVideoChaptersSchema } from "#/modules/chapters/interfaces/http/schemas/route-schemas.ts"
import { notFoundResponse } from "#/shared/errors/error-responses.ts"
import { EntityNotFoundException } from "#/shared/exceptions/entity-not-found.exception.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class DeleteVideoChaptersHandler {
  private readonly useCase: DeleteVideoChaptersUseCase

  constructor(useCase: DeleteVideoChaptersUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof deleteVideoChaptersSchema> = async (request, reply) => {
    try {
      await this.useCase.execute(new DeleteVideoChaptersDTO({ videoId: request.params.id }))

      return reply.code(204).send(null)
    } catch (error) {
      if (error instanceof EntityNotFoundException) {
        return reply.code(404).send(notFoundResponse(error.message))
      }
      throw error
    }
  }
}

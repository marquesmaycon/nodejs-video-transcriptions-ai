import type { DeleteVideoChaptersUseCase } from "#/modules/chapters/application/delete-video-chapters.use-case.ts"
import type { deleteVideoChaptersSchema } from "#/modules/chapters/interfaces/http/route-schemas.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class DeleteVideoChaptersHandler {
  private readonly useCase: DeleteVideoChaptersUseCase

  constructor(useCase: DeleteVideoChaptersUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof deleteVideoChaptersSchema> = async (request, reply) => {
    await this.useCase.execute({ videoId: request.params.id })

    return reply.code(204).send(null)
  }
}

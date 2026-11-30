import type { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"
import type { getVideoSchema } from "#/modules/videos/interfaces/http/route-schemas.ts"
import { toVideo } from "#/modules/videos/mapper.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class GetVideoByIdHandler {
  private readonly useCase: GetVideoByIdUseCase

  constructor(useCase: GetVideoByIdUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof getVideoSchema> = async (request, reply) => {
    const video = await this.useCase.execute({ videoId: request.params.id })

    return reply.code(200).send(toVideo(video))
  }
}

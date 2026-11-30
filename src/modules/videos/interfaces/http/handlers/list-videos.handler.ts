import type { ListVideosUseCase } from "#/modules/videos/application/list-videos.use-case.ts"
import type { listVideosSchema } from "#/modules/videos/interfaces/http/schemas/route-schemas.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class ListVideosHandler {
  private readonly useCase: ListVideosUseCase

  constructor(useCase: ListVideosUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof listVideosSchema> = async (_request, reply) => {
    const videos = await this.useCase.execute()

    return reply.code(200).send(
      videos.map((video) => ({
        id: video.id,
        video_url: video.url,
        video_id: video.externalId,
        created_at: video.createdAt,
        updated_at: video.updatedAt
      }))
    )
  }
}

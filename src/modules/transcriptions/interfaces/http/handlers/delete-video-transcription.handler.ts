import type { DeleteVideoTranscriptionUseCase } from "#/modules/transcriptions/application/delete-video-transcription.use-case.ts"
import type { deleteVideoTranscriptionSchema } from "#/modules/transcriptions/interfaces/http/route-schemas.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class DeleteVideoTranscriptionHandler {
  private readonly useCase: DeleteVideoTranscriptionUseCase

  constructor(useCase: DeleteVideoTranscriptionUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof deleteVideoTranscriptionSchema> = async (request, reply) => {
    await this.useCase.execute({ videoId: request.params.id })

    return reply.code(204).send(null)
  }
}

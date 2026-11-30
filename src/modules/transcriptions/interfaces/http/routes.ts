import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import type { CreateVideoTranscriptionHandler } from "#/modules/transcriptions/interfaces/http/handlers/create-video-transcription.handler.ts"
import type { DeleteVideoTranscriptionHandler } from "#/modules/transcriptions/interfaces/http/handlers/delete-video-transcription.handler.ts"
import type { GetVideoTranscriptionHandler } from "#/modules/transcriptions/interfaces/http/handlers/get-video-transcription.handler.ts"
import {
  createVideoTranscriptionSchema,
  deleteVideoTranscriptionSchema,
  getVideoTranscriptionSchema
} from "#/modules/transcriptions/interfaces/http/schemas/route-schemas.ts"

export type VideoTranscriptionRoutesOptions = {
  handlers: {
    getVideoTranscription: GetVideoTranscriptionHandler
    createVideoTranscription: CreateVideoTranscriptionHandler
    deleteVideoTranscription: DeleteVideoTranscriptionHandler
  }
}

export const videoTranscriptionRoutes: FastifyPluginAsyncZod<VideoTranscriptionRoutesOptions> = async (
  app,
  { handlers }
) => {
  app.get("/videos/:id/transcriptions", { schema: getVideoTranscriptionSchema }, handlers.getVideoTranscription.handle)
  app.post(
    "/videos/:id/transcriptions",
    { schema: createVideoTranscriptionSchema },
    handlers.createVideoTranscription.handle
  )
  app.delete(
    "/videos/:id/transcriptions",
    { schema: deleteVideoTranscriptionSchema },
    handlers.deleteVideoTranscription.handle
  )
}

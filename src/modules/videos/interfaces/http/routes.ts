import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import type { CreateVideoHandler } from "#/modules/videos/interfaces/http/handlers/create-video.handler.ts"
import type { GetVideoByIdHandler } from "#/modules/videos/interfaces/http/handlers/get-video-by-id.handler.ts"
import type { ListVideosHandler } from "#/modules/videos/interfaces/http/handlers/list-videos.handler.ts"
import {
  createVideoSchema,
  getVideoByIdSchema,
  listVideosSchema
} from "#/modules/videos/interfaces/http/schemas/route-schemas.ts"

export type VideoRoutesOptions = {
  handlers: {
    listVideos: ListVideosHandler
    getVideoById: GetVideoByIdHandler
    createVideo: CreateVideoHandler
  }
}

export const videoRoutes: FastifyPluginAsyncZod<VideoRoutesOptions> = async (app, { handlers }) => {
  app.get("/videos", { schema: listVideosSchema }, handlers.listVideos.handle)
  app.get("/videos/:id", { schema: getVideoByIdSchema }, handlers.getVideoById.handle)
  app.post("/videos", { schema: createVideoSchema }, handlers.createVideo.handle)
}

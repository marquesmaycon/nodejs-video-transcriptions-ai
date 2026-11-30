import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import type { CreateVideoChaptersHandler } from "#/modules/chapters/interfaces/http/handlers/create-video-chapters.handler.ts"
import type { DeleteVideoChaptersHandler } from "#/modules/chapters/interfaces/http/handlers/delete-video-chapters.handler.ts"
import type { ListVideoChaptersHandler } from "#/modules/chapters/interfaces/http/handlers/list-video-chapters.handler.ts"
import {
  createVideoChaptersSchema,
  deleteVideoChaptersSchema,
  listVideoChaptersSchema
} from "#/modules/chapters/interfaces/http/schemas/route-schemas.ts"

export type VideoChapterRoutesOptions = {
  handlers: {
    listVideoChapters: ListVideoChaptersHandler
    createVideoChapters: CreateVideoChaptersHandler
    deleteVideoChapters: DeleteVideoChaptersHandler
  }
}

export const videoChapterRoutes: FastifyPluginAsyncZod<VideoChapterRoutesOptions> = async (app, { handlers }) => {
  app.get("/videos/:id/chapters", { schema: listVideoChaptersSchema }, handlers.listVideoChapters.handle)
  app.post("/videos/:id/chapters", { schema: createVideoChaptersSchema }, handlers.createVideoChapters.handle)
  app.delete("/videos/:id/chapters", { schema: deleteVideoChaptersSchema }, handlers.deleteVideoChapters.handle)
}

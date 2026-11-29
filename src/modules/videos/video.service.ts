import { desc, eq } from "drizzle-orm"

import { videoNotFoundResponse } from "#/modules/videos/video.errors.ts"
import { buildVideoValues } from "#/modules/videos/video.mapper.ts"
import { type Video, videos } from "#/modules/videos/video.table.ts"
import { db } from "#/shared/database/client.ts"
import { NotFoundError } from "#/shared/errors/not-found-error.ts"

export const videoService = {
  /** Lista os vídeos, do mais recente para o mais antigo. */
  async list() {
    return db.select().from(videos).orderBy(desc(videos.created_at))
  },

  async findById(id: string) {
    const [video] = await db.select().from(videos).where(eq(videos.id, id)).limit(1)
    return video
  },

  async create(url: string) {
    const [video] = await db.insert(videos).values(buildVideoValues(url)).returning()
    return video
  }
}

/** Busca o vídeo pelo id ou lança `NotFoundError` (respondido como 404 pelo error handler). */
export async function findVideoOrFail(id: string): Promise<Video> {
  const video = await videoService.findById(id)
  if (!video) throw new NotFoundError(videoNotFoundResponse.message)
  return video
}

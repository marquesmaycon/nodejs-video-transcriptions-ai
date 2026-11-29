import { desc, eq } from "drizzle-orm"

import { db } from "#/db/index.ts"
import { type Video, videos } from "#/db/schema.ts"
import { videoNotFoundResponse } from "#/errors/error-responses.ts"
import { NotFoundError } from "#/errors/not-found-error.ts"
import { buildVideoValues } from "#/mappers/video.mapper.ts"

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

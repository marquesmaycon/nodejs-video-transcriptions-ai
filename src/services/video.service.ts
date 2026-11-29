import { desc, eq } from "drizzle-orm"

import { db } from "#/db/index.ts"
import { videos } from "#/db/schema.ts"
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

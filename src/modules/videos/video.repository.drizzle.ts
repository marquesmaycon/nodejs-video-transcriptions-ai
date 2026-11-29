import { desc, eq } from "drizzle-orm"

import { buildVideoValues } from "#/modules/videos/video.mapper.ts"
import type { VideoRepository } from "#/modules/videos/video.repository.ts"
import { type Video, videos } from "#/modules/videos/video.table.ts"
import type { Database } from "#/shared/database/client.ts"

export class DrizzleVideoRepository implements VideoRepository {
  private readonly db: Database

  constructor(db: Database) {
    this.db = db
  }

  async list(): Promise<Video[]> {
    return this.db.select().from(videos).orderBy(desc(videos.created_at))
  }

  async findById(id: string): Promise<Video | undefined> {
    const [video] = await this.db.select().from(videos).where(eq(videos.id, id)).limit(1)
    return video
  }

  async create(url: string): Promise<Video> {
    const [video] = await this.db.insert(videos).values(buildVideoValues(url)).returning()
    if (!video) throw new Error("O INSERT do vídeo não retornou nenhuma linha.")
    return video
  }
}

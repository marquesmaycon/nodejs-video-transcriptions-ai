import { desc, eq } from "drizzle-orm"

import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import { type Video, videos } from "#/modules/videos/infrastructure/storage/table.ts"
import { buildVideoValues } from "#/modules/videos/mapper.ts"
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

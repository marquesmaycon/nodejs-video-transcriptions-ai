import { desc, eq } from "drizzle-orm"

import { Video } from "#/modules/videos/domain/video.ts"
import { toPersistence } from "#/modules/videos/infrastructure/storage/mapper.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import { videos } from "#/modules/videos/infrastructure/storage/tables.ts"
import type { Database } from "#/shared/database/client.ts"

export class DrizzleVideoRepository implements VideoRepository {
  private readonly db: Database

  constructor(db: Database) {
    this.db = db
  }

  async list(): Promise<Video[]> {
    const rows = await this.db.select().from(videos).orderBy(desc(videos.created_at))
    return rows.map(Video.toEntity)
  }

  async findById(id: string): Promise<Video | undefined> {
    const [row] = await this.db.select().from(videos).where(eq(videos.id, id)).limit(1)
    return row ? Video.toEntity(row) : undefined
  }

  async create(video: Video): Promise<Video> {
    const [row] = await this.db.insert(videos).values(toPersistence(video)).returning()
    if (!row) throw new Error("O INSERT do vídeo não retornou nenhuma linha.")
    return Video.toEntity(row)
  }
}

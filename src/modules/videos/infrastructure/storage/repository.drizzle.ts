import { desc, eq } from "drizzle-orm"

import { Video } from "#/modules/videos/domain/video.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"
import { type VideoRow, videos } from "#/modules/videos/infrastructure/storage/tables.ts"
import type { Database } from "#/shared/database/client.ts"

/** Converte a linha do banco na entidade. O vídeo já existe: instancia direto, sem gerar novos valores. */
function toEntity(row: VideoRow): Video {
  return new Video({
    id: row.id,
    url: row.video_url,
    externalId: row.video_id,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  })
}

export class DrizzleVideoRepository implements VideoRepository {
  private readonly db: Database

  constructor(db: Database) {
    this.db = db
  }

  async list(): Promise<Video[]> {
    const rows = await this.db.select().from(videos).orderBy(desc(videos.created_at))
    return rows.map(toEntity)
  }

  async findById(id: string): Promise<Video | undefined> {
    const [row] = await this.db.select().from(videos).where(eq(videos.id, id)).limit(1)
    return row ? toEntity(row) : undefined
  }

  async create(video: Video): Promise<Video> {
    const [row] = await this.db
      .insert(videos)
      .values({
        id: video.id,
        video_url: video.url,
        video_id: video.externalId,
        created_at: video.createdAt,
        updated_at: video.updatedAt
      })
      .returning()
    if (!row) throw new Error("O INSERT do vídeo não retornou nenhuma linha.")
    return toEntity(row)
  }
}

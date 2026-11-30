import { asc, eq } from "drizzle-orm"

import { Chapter } from "#/modules/chapters/domain/chapter.ts"
import { toPersistence } from "#/modules/chapters/infrastructure/storage/mapper.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import { videoChapters } from "#/modules/chapters/infrastructure/storage/tables.ts"
import type { Database } from "#/shared/database/client.ts"

export class DrizzleChapterRepository implements ChapterRepository {
  private readonly db: Database

  constructor(db: Database) {
    this.db = db
  }

  async listByVideoId(videoId: string): Promise<Chapter[]> {
    const rows = await this.db
      .select()
      .from(videoChapters)
      .where(eq(videoChapters.video_id, videoId))
      .orderBy(asc(videoChapters.position))
    return rows.map(Chapter.toEntity)
  }

  /** Um único INSERT com todas as linhas. */
  async createMany(chapters: Chapter[]): Promise<Chapter[]> {
    const rows = await this.db.insert(videoChapters).values(chapters.map(toPersistence)).returning()
    return rows.sort((a, b) => a.position - b.position).map(Chapter.toEntity)
  }

  async deleteByVideoId(videoId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(videoChapters)
      .where(eq(videoChapters.video_id, videoId))
      .returning({ id: videoChapters.id })
    return deleted.length > 0
  }
}

import { asc, eq } from "drizzle-orm"

import type { GeneratedChapter } from "#/modules/chapters/domain.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import { type VideoChapter, videoChapters } from "#/modules/chapters/infrastructure/storage/table.ts"
import type { Database } from "#/shared/database/client.ts"

export class DrizzleChapterRepository implements ChapterRepository {
  private readonly db: Database

  constructor(db: Database) {
    this.db = db
  }

  async listByVideoId(videoId: string): Promise<VideoChapter[]> {
    return this.db
      .select()
      .from(videoChapters)
      .where(eq(videoChapters.video_id, videoId))
      .orderBy(asc(videoChapters.position))
  }

  /** Um único INSERT com todas as linhas. */
  async createMany(videoId: string, chapters: GeneratedChapter[]): Promise<VideoChapter[]> {
    const rows = await this.db
      .insert(videoChapters)
      .values(chapters.map((chapter) => ({ video_id: videoId, ...chapter })))
      .returning()
    return rows.sort((a, b) => a.position - b.position)
  }

  async deleteByVideoId(videoId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(videoChapters)
      .where(eq(videoChapters.video_id, videoId))
      .returning({ id: videoChapters.id })
    return deleted.length > 0
  }
}

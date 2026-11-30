import { asc, eq } from "drizzle-orm"

import { Chapter } from "#/modules/chapters/domain/chapter.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import { type ChapterRow, videoChapters } from "#/modules/chapters/infrastructure/storage/tables.ts"
import type { Database } from "#/shared/database/client.ts"

/** Converte a linha do banco na entidade. O capítulo já existe: instancia direto, sem gerar novos valores. */
function toEntity(row: ChapterRow): Chapter {
  return new Chapter({
    id: row.id,
    videoId: row.video_id,
    position: row.position,
    title: row.title,
    summary: row.summary,
    startSeconds: row.start_seconds,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  })
}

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
    return rows.map(toEntity)
  }

  /** Um único INSERT com todas as linhas. */
  async createMany(chapters: Chapter[]): Promise<Chapter[]> {
    const rows = await this.db
      .insert(videoChapters)
      .values(
        chapters.map((chapter) => ({
          id: chapter.id,
          video_id: chapter.videoId,
          position: chapter.position,
          title: chapter.title,
          summary: chapter.summary,
          start_seconds: chapter.startSeconds,
          created_at: chapter.createdAt,
          updated_at: chapter.updatedAt
        }))
      )
      .returning()
    return rows.sort((a, b) => a.position - b.position).map(toEntity)
  }

  async deleteByVideoId(videoId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(videoChapters)
      .where(eq(videoChapters.video_id, videoId))
      .returning({ id: videoChapters.id })
    return deleted.length > 0
  }
}

import { eq } from "drizzle-orm"

import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import { type VideoTranscription, videoTranscriptions } from "#/modules/transcriptions/infrastructure/storage/table.ts"
import type { GeneratedTranscription } from "#/modules/transcriptions/service.ts"
import type { Database } from "#/shared/database/client.ts"

export class DrizzleTranscriptionRepository implements TranscriptionRepository {
  private readonly db: Database

  constructor(db: Database) {
    this.db = db
  }

  async findByVideoId(videoId: string): Promise<VideoTranscription | undefined> {
    const [transcription] = await this.db
      .select()
      .from(videoTranscriptions)
      .where(eq(videoTranscriptions.video_id, videoId))
      .limit(1)
    return transcription
  }

  async create(videoId: string, { content, segments }: GeneratedTranscription): Promise<VideoTranscription> {
    const [transcription] = await this.db
      .insert(videoTranscriptions)
      .values({ video_id: videoId, content, segments })
      .returning()
    if (!transcription) throw new Error("O INSERT da transcrição não retornou nenhuma linha.")
    return transcription
  }

  async update(
    videoId: string,
    { content, segments }: GeneratedTranscription
  ): Promise<VideoTranscription | undefined> {
    const [transcription] = await this.db
      .update(videoTranscriptions)
      .set({ content, segments })
      .where(eq(videoTranscriptions.video_id, videoId))
      .returning()
    return transcription
  }

  async deleteByVideoId(videoId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(videoTranscriptions)
      .where(eq(videoTranscriptions.video_id, videoId))
      .returning({ id: videoTranscriptions.id })
    return deleted.length > 0
  }
}

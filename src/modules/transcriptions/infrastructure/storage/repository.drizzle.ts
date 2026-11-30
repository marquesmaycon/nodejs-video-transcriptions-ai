import { eq } from "drizzle-orm"

import { Transcription } from "#/modules/transcriptions/domain/transcription.ts"
import { toPersistence } from "#/modules/transcriptions/infrastructure/storage/mapper.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import { videoTranscriptions } from "#/modules/transcriptions/infrastructure/storage/tables.ts"
import type { Database } from "#/shared/database/client.ts"

export class DrizzleTranscriptionRepository implements TranscriptionRepository {
  private readonly db: Database

  constructor(db: Database) {
    this.db = db
  }

  async findByVideoId(videoId: string): Promise<Transcription | undefined> {
    const [row] = await this.db
      .select()
      .from(videoTranscriptions)
      .where(eq(videoTranscriptions.video_id, videoId))
      .limit(1)
    return row ? Transcription.toEntity(row) : undefined
  }

  async create(transcription: Transcription): Promise<Transcription> {
    const [row] = await this.db.insert(videoTranscriptions).values(toPersistence(transcription)).returning()
    if (!row) throw new Error("O INSERT da transcrição não retornou nenhuma linha.")
    return Transcription.toEntity(row)
  }

  async update(transcription: Transcription): Promise<Transcription | undefined> {
    const { content, segments, updated_at } = toPersistence(transcription)
    const [row] = await this.db
      .update(videoTranscriptions)
      .set({ content, segments, updated_at })
      .where(eq(videoTranscriptions.id, transcription.id))
      .returning()
    return row ? Transcription.toEntity(row) : undefined
  }

  async deleteByVideoId(videoId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(videoTranscriptions)
      .where(eq(videoTranscriptions.video_id, videoId))
      .returning({ id: videoTranscriptions.id })
    return deleted.length > 0
  }
}

import { eq } from "drizzle-orm"

import { Transcription } from "#/modules/transcriptions/domain/transcription.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import { type TranscriptionRow, videoTranscriptions } from "#/modules/transcriptions/infrastructure/storage/tables.ts"
import type { Database } from "#/shared/database/client.ts"

/** Converte a linha do banco na entidade. A transcrição já existe: instancia direto, sem gerar novos valores. */
function toEntity(row: TranscriptionRow): Transcription {
  return new Transcription({
    id: row.id,
    videoId: row.video_id,
    content: row.content,
    segments: row.segments,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  })
}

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
    return row ? toEntity(row) : undefined
  }

  async create(transcription: Transcription): Promise<Transcription> {
    const [row] = await this.db
      .insert(videoTranscriptions)
      .values({
        id: transcription.id,
        video_id: transcription.videoId,
        content: transcription.content,
        segments: transcription.segments,
        created_at: transcription.createdAt,
        updated_at: transcription.updatedAt
      })
      .returning()
    if (!row) throw new Error("O INSERT da transcrição não retornou nenhuma linha.")
    return toEntity(row)
  }

  async update(transcription: Transcription): Promise<Transcription | undefined> {
    const [row] = await this.db
      .update(videoTranscriptions)
      .set({
        content: transcription.content,
        segments: transcription.segments,
        updated_at: transcription.updatedAt
      })
      .where(eq(videoTranscriptions.id, transcription.id))
      .returning()
    return row ? toEntity(row) : undefined
  }

  async deleteByVideoId(videoId: string): Promise<boolean> {
    const deleted = await this.db
      .delete(videoTranscriptions)
      .where(eq(videoTranscriptions.video_id, videoId))
      .returning({ id: videoTranscriptions.id })
    return deleted.length > 0
  }
}

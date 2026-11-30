import type { Transcription } from "#/modules/transcriptions/domain/transcription.ts"

export interface TranscriptionRepository {
  findByVideoId(videoId: string): Promise<Transcription | undefined>
  create(transcription: Transcription): Promise<Transcription>
  /** Persiste o conteúdo atual da transcrição (usado para regerar transcrições antigas, sem tempos). */
  update(transcription: Transcription): Promise<Transcription | undefined>
  /** Remove a transcrição do vídeo. Retorna `false` se não havia transcrição. */
  deleteByVideoId(videoId: string): Promise<boolean>
}

import type { VideoTranscription } from "#/modules/transcriptions/infrastructure/storage/table.ts"
import type { GeneratedTranscription } from "#/modules/transcriptions/service.ts"

export interface TranscriptionRepository {
  findByVideoId(videoId: string): Promise<VideoTranscription | undefined>
  create(videoId: string, transcription: GeneratedTranscription): Promise<VideoTranscription>
  /** Substitui o conteúdo da transcrição do vídeo (usado para regerar transcrições antigas, sem tempos). */
  update(videoId: string, transcription: GeneratedTranscription): Promise<VideoTranscription | undefined>
  /** Remove a transcrição do vídeo. Retorna `false` se não havia transcrição. */
  deleteByVideoId(videoId: string): Promise<boolean>
}

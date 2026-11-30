import { TranscriptionNotFoundError } from "#/modules/transcriptions/errors.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import type { VideoTranscription } from "#/modules/transcriptions/infrastructure/storage/table.ts"
import type { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"

export type GetVideoTranscriptionDependencies = {
  getVideoById: Pick<GetVideoByIdUseCase, "execute">
  transcriptionRepository: TranscriptionRepository
}

export type GetVideoTranscriptionInput = { videoId: string }

/** Retorna a transcrição do vídeo ou lança `TranscriptionNotFoundError`. */
export class GetVideoTranscriptionUseCase {
  private readonly deps: GetVideoTranscriptionDependencies

  constructor(deps: GetVideoTranscriptionDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: GetVideoTranscriptionInput): Promise<VideoTranscription> {
    const video = await this.deps.getVideoById.execute({ videoId })

    const transcription = await this.deps.transcriptionRepository.findByVideoId(video.id)
    if (!transcription) throw new TranscriptionNotFoundError()

    return transcription
  }
}

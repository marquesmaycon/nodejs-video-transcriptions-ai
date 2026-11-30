import { TranscriptionNotFoundError } from "#/modules/transcriptions/errors.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import type { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"

export type DeleteVideoTranscriptionDependencies = {
  getVideoById: Pick<GetVideoByIdUseCase, "execute">
  transcriptionRepository: TranscriptionRepository
}

export type DeleteVideoTranscriptionInput = { videoId: string }

/** Remove a transcrição do vídeo ou lança `TranscriptionNotFoundError` se não havia. */
export class DeleteVideoTranscriptionUseCase {
  private readonly deps: DeleteVideoTranscriptionDependencies

  constructor(deps: DeleteVideoTranscriptionDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: DeleteVideoTranscriptionInput): Promise<void> {
    const video = await this.deps.getVideoById.execute({ videoId })

    const deleted = await this.deps.transcriptionRepository.deleteByVideoId(video.id)
    if (!deleted) throw new TranscriptionNotFoundError()
  }
}

import type { DeleteVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/delete-video-transcription.dto.ts"
import { TranscriptionNotFoundError } from "#/modules/transcriptions/application/exceptions.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import type { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type DeleteVideoTranscriptionDependencies = {
  getVideoById: UseCase<GetVideoByIdDTO, ReturnVideoDTO>
  transcriptionRepository: TranscriptionRepository
}

/** Remove a transcrição do vídeo ou lança `TranscriptionNotFoundError` se não havia. */
export class DeleteVideoTranscriptionUseCase implements UseCase<DeleteVideoTranscriptionDTO, void> {
  private readonly deps: DeleteVideoTranscriptionDependencies

  constructor(deps: DeleteVideoTranscriptionDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: DeleteVideoTranscriptionDTO): Promise<void> {
    const video = await this.deps.getVideoById.execute(new GetVideoByIdDTO({ videoId }))

    const deleted = await this.deps.transcriptionRepository.deleteByVideoId(video.id)
    if (!deleted) throw new TranscriptionNotFoundError()
  }
}

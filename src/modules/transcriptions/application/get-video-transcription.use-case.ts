import type { GetVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/get-video-transcription.dto.ts"
import { ReturnTranscriptionDTO } from "#/modules/transcriptions/application/dto/return-transcription.dto.ts"
import { TranscriptionNotFoundError } from "#/modules/transcriptions/application/exceptions.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import type { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type GetVideoTranscriptionDependencies = {
  getVideoById: UseCase<GetVideoByIdDTO, ReturnVideoDTO>
  transcriptionRepository: TranscriptionRepository
}

/** Retorna a transcrição do vídeo ou lança `TranscriptionNotFoundError`. */
export class GetVideoTranscriptionUseCase implements UseCase<GetVideoTranscriptionDTO, ReturnTranscriptionDTO> {
  private readonly deps: GetVideoTranscriptionDependencies

  constructor(deps: GetVideoTranscriptionDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: GetVideoTranscriptionDTO): Promise<ReturnTranscriptionDTO> {
    const video = await this.deps.getVideoById.execute(new GetVideoByIdDTO({ videoId }))

    const transcription = await this.deps.transcriptionRepository.findByVideoId(video.id)
    if (!transcription) throw new TranscriptionNotFoundError()

    return ReturnTranscriptionDTO.fromEntity(transcription)
  }
}

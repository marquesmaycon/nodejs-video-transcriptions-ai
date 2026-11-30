import type { CreateVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/create-video-transcription.dto.ts"
import { ReturnTranscriptionDTO } from "#/modules/transcriptions/application/dto/return-transcription.dto.ts"
import { TranscriptionAlreadyExistsError } from "#/modules/transcriptions/application/exceptions.ts"
import { Transcription } from "#/modules/transcriptions/domain/transcription.ts"
import type { videoTranscriptionService } from "#/modules/transcriptions/infrastructure/ai/service.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import type { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type CreateVideoTranscriptionDependencies = {
  getVideoById: UseCase<GetVideoByIdDTO, ReturnVideoDTO>
  transcriptionRepository: TranscriptionRepository
  videoTranscriptionService: Pick<typeof videoTranscriptionService, "generate">
}

/** Gera a transcrição do vídeo com IA e a salva. Lança `TranscriptionAlreadyExistsError` se já existir. */
export class CreateVideoTranscriptionUseCase implements UseCase<CreateVideoTranscriptionDTO, ReturnTranscriptionDTO> {
  private readonly deps: CreateVideoTranscriptionDependencies

  constructor(deps: CreateVideoTranscriptionDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: CreateVideoTranscriptionDTO): Promise<ReturnTranscriptionDTO> {
    const { getVideoById, transcriptionRepository, videoTranscriptionService } = this.deps
    const video = await getVideoById.execute(new GetVideoByIdDTO({ videoId }))

    // Verifica antes de chamar a IA para não gastar uma geração à toa.
    // Requisições concorrentes ainda são barradas pela constraint UNIQUE (o erro de banco sobe para a interface).
    if (await transcriptionRepository.findByVideoId(video.id)) {
      throw new TranscriptionAlreadyExistsError()
    }

    const generated = await videoTranscriptionService.generate(video.url)
    const transcription = await transcriptionRepository.create(
      Transcription.create({ videoId: video.id, ...generated })
    )
    return ReturnTranscriptionDTO.fromEntity(transcription)
  }
}

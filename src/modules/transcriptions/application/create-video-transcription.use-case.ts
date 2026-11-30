import { Transcription } from "#/modules/transcriptions/domain/transcription.ts"
import { TranscriptionAlreadyExistsError } from "#/modules/transcriptions/errors.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import type { videoTranscriptionService } from "#/modules/transcriptions/service.ts"
import type { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"

export type CreateVideoTranscriptionDependencies = {
  getVideoById: Pick<GetVideoByIdUseCase, "execute">
  transcriptionRepository: TranscriptionRepository
  videoTranscriptionService: Pick<typeof videoTranscriptionService, "generate">
}

export type CreateVideoTranscriptionInput = { videoId: string }

/** Gera a transcrição do vídeo com IA e a salva. Lança `TranscriptionAlreadyExistsError` se já existir. */
export class CreateVideoTranscriptionUseCase {
  private readonly deps: CreateVideoTranscriptionDependencies

  constructor(deps: CreateVideoTranscriptionDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: CreateVideoTranscriptionInput): Promise<Transcription> {
    const { getVideoById, transcriptionRepository, videoTranscriptionService } = this.deps
    const video = await getVideoById.execute({ videoId })

    // Verifica antes de chamar a IA para não gastar uma geração à toa.
    // Requisições concorrentes ainda são barradas pela constraint UNIQUE (o erro de banco sobe para a interface).
    if (await transcriptionRepository.findByVideoId(video.id)) {
      throw new TranscriptionAlreadyExistsError()
    }

    const generated = await videoTranscriptionService.generate(video.url)
    return transcriptionRepository.create(Transcription.create({ videoId: video.id, ...generated }))
  }
}

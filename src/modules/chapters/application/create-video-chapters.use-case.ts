import { ChaptersAlreadyExistError } from "#/modules/chapters/errors.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import type { VideoChapter } from "#/modules/chapters/infrastructure/storage/table.ts"
import type { videoChapterService } from "#/modules/chapters/service.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import type { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"

export type CreateVideoChaptersDependencies = {
  getVideoById: Pick<GetVideoByIdUseCase, "execute">
  transcriptionRepository: TranscriptionRepository
  chapterRepository: ChapterRepository
  videoChapterService: Pick<typeof videoChapterService, "generateForVideo">
}

export type CreateVideoChaptersInput = { videoId: string }

/** Gera os capítulos do vídeo com IA e os salva. Lança `ChaptersAlreadyExistError` se já existirem. */
export class CreateVideoChaptersUseCase {
  private readonly deps: CreateVideoChaptersDependencies

  constructor(deps: CreateVideoChaptersDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: CreateVideoChaptersInput): Promise<VideoChapter[]> {
    const { getVideoById, transcriptionRepository, chapterRepository, videoChapterService } = this.deps
    const video = await getVideoById.execute({ videoId })

    // Verifica antes de chamar a IA para não gastar uma geração à toa.
    // Requisições concorrentes ainda são barradas pela constraint UNIQUE (o erro de banco sobe para a interface).
    const existing = await chapterRepository.listByVideoId(video.id)
    if (existing.length > 0) throw new ChaptersAlreadyExistError()

    return videoChapterService.generateForVideo(video, { transcriptionRepository, chapterRepository })
  }
}

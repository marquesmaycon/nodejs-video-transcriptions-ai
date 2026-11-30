import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import type { VideoChapter } from "#/modules/chapters/infrastructure/storage/table.ts"
import type { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"

export type ListVideoChaptersDependencies = {
  getVideoById: Pick<GetVideoByIdUseCase, "execute">
  chapterRepository: ChapterRepository
}

export type ListVideoChaptersInput = { videoId: string }

/** Lista os capítulos do vídeo (vazio se ainda não foram gerados). */
export class ListVideoChaptersUseCase {
  private readonly deps: ListVideoChaptersDependencies

  constructor(deps: ListVideoChaptersDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: ListVideoChaptersInput): Promise<VideoChapter[]> {
    const video = await this.deps.getVideoById.execute({ videoId })
    return this.deps.chapterRepository.listByVideoId(video.id)
  }
}

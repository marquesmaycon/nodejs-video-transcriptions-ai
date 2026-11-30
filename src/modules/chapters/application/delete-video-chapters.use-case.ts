import { ChaptersNotFoundError } from "#/modules/chapters/errors.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import type { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"

export type DeleteVideoChaptersDependencies = {
  getVideoById: Pick<GetVideoByIdUseCase, "execute">
  chapterRepository: ChapterRepository
}

export type DeleteVideoChaptersInput = { videoId: string }

/** Remove os capítulos do vídeo ou lança `ChaptersNotFoundError` se não havia. */
export class DeleteVideoChaptersUseCase {
  private readonly deps: DeleteVideoChaptersDependencies

  constructor(deps: DeleteVideoChaptersDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: DeleteVideoChaptersInput): Promise<void> {
    const video = await this.deps.getVideoById.execute({ videoId })

    const deleted = await this.deps.chapterRepository.deleteByVideoId(video.id)
    if (!deleted) throw new ChaptersNotFoundError()
  }
}

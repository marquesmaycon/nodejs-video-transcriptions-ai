import type { DeleteVideoChaptersDTO } from "#/modules/chapters/application/dto/delete-video-chapters.dto.ts"
import { ChaptersNotFoundError } from "#/modules/chapters/application/exceptions.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import type { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type DeleteVideoChaptersDependencies = {
  getVideoById: UseCase<GetVideoByIdDTO, ReturnVideoDTO>
  chapterRepository: ChapterRepository
}

/** Remove os capítulos do vídeo ou lança `ChaptersNotFoundError` se não havia. */
export class DeleteVideoChaptersUseCase implements UseCase<DeleteVideoChaptersDTO, void> {
  private readonly deps: DeleteVideoChaptersDependencies

  constructor(deps: DeleteVideoChaptersDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: DeleteVideoChaptersDTO): Promise<void> {
    const video = await this.deps.getVideoById.execute(new GetVideoByIdDTO({ videoId }))

    const deleted = await this.deps.chapterRepository.deleteByVideoId(video.id)
    if (!deleted) throw new ChaptersNotFoundError()
  }
}

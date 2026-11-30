import type { ListVideoChaptersDTO } from "#/modules/chapters/application/dto/list-video-chapters.dto.ts"
import { ReturnChapterDTO } from "#/modules/chapters/application/dto/return-chapter.dto.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import type { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type ListVideoChaptersDependencies = {
  getVideoById: UseCase<GetVideoByIdDTO, ReturnVideoDTO>
  chapterRepository: ChapterRepository
}

/** Lista os capítulos do vídeo (vazio se ainda não foram gerados). */
export class ListVideoChaptersUseCase implements UseCase<ListVideoChaptersDTO, ReturnChapterDTO[]> {
  private readonly deps: ListVideoChaptersDependencies

  constructor(deps: ListVideoChaptersDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: ListVideoChaptersDTO): Promise<ReturnChapterDTO[]> {
    const video = await this.deps.getVideoById.execute(new GetVideoByIdDTO({ videoId }))
    const chapters = await this.deps.chapterRepository.listByVideoId(video.id)
    return chapters.map(ReturnChapterDTO.fromEntity)
  }
}

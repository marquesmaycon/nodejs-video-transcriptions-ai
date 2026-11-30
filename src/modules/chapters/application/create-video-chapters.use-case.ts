import type { CreateVideoChaptersDTO } from "#/modules/chapters/application/dto/create-video-chapters.dto.ts"
import { ReturnChapterDTO } from "#/modules/chapters/application/dto/return-chapter.dto.ts"
import { ChaptersAlreadyExistError } from "#/modules/chapters/application/exceptions.ts"
import type { ChaptersGenerator } from "#/modules/chapters/application/ports/chapters-generator.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import type { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type CreateVideoChaptersDependencies = {
  getVideoById: UseCase<GetVideoByIdDTO, ReturnVideoDTO>
  transcriptionRepository: TranscriptionRepository
  chapterRepository: ChapterRepository
  generateVideoChapters: ChaptersGenerator
}

/** Gera os capítulos do vídeo com IA e os salva. Lança `ChaptersAlreadyExistError` se já existirem. */
export class CreateVideoChaptersUseCase implements UseCase<CreateVideoChaptersDTO, ReturnChapterDTO[]> {
  private readonly deps: CreateVideoChaptersDependencies

  constructor(deps: CreateVideoChaptersDependencies) {
    this.deps = deps
  }

  async execute({ videoId }: CreateVideoChaptersDTO): Promise<ReturnChapterDTO[]> {
    const { getVideoById, transcriptionRepository, chapterRepository, generateVideoChapters } = this.deps
    const video = await getVideoById.execute(new GetVideoByIdDTO({ videoId }))

    // Verifica antes de chamar a IA para não gastar uma geração à toa.
    // Requisições concorrentes ainda são barradas pela constraint UNIQUE (o erro de banco sobe para a interface).
    const existing = await chapterRepository.listByVideoId(video.id)
    if (existing.length > 0) throw new ChaptersAlreadyExistError()

    await generateVideoChapters(video, { transcriptionRepository, chapterRepository })

    const chapters = await chapterRepository.listByVideoId(video.id)
    return chapters.map(ReturnChapterDTO.fromEntity)
  }
}

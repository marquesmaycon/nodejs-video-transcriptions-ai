import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"

/** Repositórios de que a geração de capítulos precisa para ler a transcrição e salvar os capítulos. */
export type ChaptersGeneratorDependencies = {
  transcriptionRepository: TranscriptionRepository
  chapterRepository: ChapterRepository
}

/** Gera e salva os capítulos de um vídeo (garantindo antes a transcrição com tempos). */
export type ChaptersGenerator = (
  video: { id: string; url: string },
  dependencies: ChaptersGeneratorDependencies
) => Promise<void>

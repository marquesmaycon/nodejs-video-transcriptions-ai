import type { Video } from "#/modules/videos/infrastructure/storage/table.ts"

export interface VideoRepository {
  /** Lista os vídeos, do mais recente para o mais antigo. */
  list(): Promise<Video[]>
  findById(id: string): Promise<Video | undefined>
  create(url: string): Promise<Video>
}

import type { Video } from "#/modules/videos/domain/video.ts"

export interface VideoRepository {
  /** Lista os vídeos, do mais recente para o mais antigo. */
  list(): Promise<Video[]>
  findById(id: string): Promise<Video | null>
  create(video: Video): Promise<Video>
}

import { videoNotFoundResponse } from "#/modules/videos/video.errors.ts"
import type { VideoRepository } from "#/modules/videos/video.repository.ts"
import type { Video } from "#/modules/videos/video.table.ts"
import { NotFoundError } from "#/shared/errors/not-found-error.ts"

/** Busca o vídeo pelo id ou lança `NotFoundError` (respondido como 404 pelo error handler). */
export async function findVideoOrFail(videoRepository: VideoRepository, id: string): Promise<Video> {
  const video = await videoRepository.findById(id)
  if (!video) throw new NotFoundError(videoNotFoundResponse.message)
  return video
}

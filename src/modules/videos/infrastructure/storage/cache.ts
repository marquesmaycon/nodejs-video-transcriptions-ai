import type { Video } from "#/modules/videos/domain/video.ts"

/** Cache dos vídeos por id, consultado antes do banco (cache-aside). */
export interface VideoCache {
  /** Devolve o vídeo em cache, ou `null` se ele não estiver lá (ou já tiver expirado). */
  get(id: string): Promise<Video | null>
  /** Grava o vídeo no cache, substituindo o anterior; a validade fica a cargo da implementação. */
  set(video: Video): Promise<void>
}

import { Video } from "#/modules/videos/domain/video.ts"
import type { VideoCache } from "#/modules/videos/infrastructure/storage/cache.ts"
import type { RedisClient } from "#/shared/cache/client.ts"

/** Chave no Redis: `video:{id}`, com o vídeo serializado em JSON. */
const VIDEO_KEY_PREFIX = "video:"

/** Vídeos não mudam depois de cadastrados, então podem ficar mais tempo em cache: 1 dia. */
export const VIDEO_CACHE_TTL_SECONDS = 60 * 60 * 24

const videoKey = (id: string) => `${VIDEO_KEY_PREFIX}${id}`

type CachedVideo = {
  id: string
  url: string
  externalId: string
  createdAt: string
  updatedAt: string
}

function toEntity(cached: CachedVideo): Video {
  return new Video({
    id: cached.id,
    url: cached.url,
    externalId: cached.externalId,
    createdAt: new Date(cached.createdAt),
    updatedAt: new Date(cached.updatedAt)
  })
}

function toCached(video: Video): CachedVideo {
  return {
    id: video.id,
    url: video.url,
    externalId: video.externalId,
    createdAt: video.createdAt.toISOString(),
    updatedAt: video.updatedAt.toISOString()
  }
}

/** Cache dos vídeos no Redis; a expiração fica a cargo do próprio Redis (TTL). */
export class RedisVideoCache implements VideoCache {
  private readonly redis: RedisClient

  constructor(redis: RedisClient) {
    this.redis = redis
  }

  async get(id: string): Promise<Video | null> {
    const value = await this.redis.get(videoKey(id))
    return value ? toEntity(JSON.parse(value) as CachedVideo) : null
  }

  async set(video: Video): Promise<void> {
    await this.redis.set(videoKey(video.id), JSON.stringify(toCached(video)), {
      expiration: { type: "EX", value: VIDEO_CACHE_TTL_SECONDS }
    })
  }
}

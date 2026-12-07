import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { CreateVideoUseCase } from "#/modules/videos/application/create-video.use-case.ts"
import { CreateVideoDTO } from "#/modules/videos/application/dto/create-video.dto.ts"
import { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import { VideoNotFoundError } from "#/modules/videos/application/exceptions.ts"
import { GetVideoByIdUseCase } from "#/modules/videos/application/get-video-by-id.use-case.ts"
import { ListVideosUseCase } from "#/modules/videos/application/list-videos.use-case.ts"
import { Video } from "#/modules/videos/domain/video.ts"
import type { VideoCache } from "#/modules/videos/infrastructure/storage/cache.ts"
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"

function makeRepository(videos: Video[] = []): VideoRepository {
  return {
    list: async () => videos,
    findById: async (id) => videos.find((video) => video.id === id) ?? null,
    create: async (video) => {
      videos.push(video)
      return video
    }
  }
}

/** Cache em memória que também conta as leituras no repositório, para verificar quando o banco é consultado. */
function makeCache(cached: Video[] = []): VideoCache & { entries: Map<string, Video> } {
  const entries = new Map(cached.map((video) => [video.id, video]))
  return {
    entries,
    get: async (id) => entries.get(id) ?? null,
    set: async (video) => {
      entries.set(video.id, video)
    }
  }
}

function countFindById(repository: VideoRepository) {
  const calls: string[] = []
  const findById = repository.findById
  repository.findById = async (id) => {
    calls.push(id)
    return findById(id)
  }
  return calls
}

describe("videos use cases", () => {
  describe("CreateVideoUseCase", () => {
    it("salva o vídeo e devolve um ReturnVideoDTO", async () => {
      const videos: Video[] = []
      const useCase = new CreateVideoUseCase({
        videoRepository: makeRepository(videos),
        scheduleVideoProcessing: () => {}
      })

      const result = await useCase.execute(new CreateVideoDTO({ url: "https://example.com/videos/abc123" }))

      assert.ok(result instanceof ReturnVideoDTO)
      assert.ok(!(result instanceof Video))
      assert.equal(videos.length, 1)
      assert.equal(result.id, videos[0]?.id)
      assert.equal(result.url, "https://example.com/videos/abc123")
      assert.equal(result.externalId, "abc123")
    })

    it("agenda o processamento do vídeo depois de salvá-lo", async () => {
      const videos: Video[] = []
      const scheduled: { videoId: string; saved: boolean }[] = []
      const useCase = new CreateVideoUseCase({
        videoRepository: makeRepository(videos),
        scheduleVideoProcessing: (videoId) => {
          scheduled.push({ videoId, saved: videos.some((video) => video.id === videoId) })
        }
      })

      const result = await useCase.execute(new CreateVideoDTO({ url: "https://example.com/videos/abc123" }))

      assert.deepEqual(scheduled, [{ videoId: result.id, saved: true }])
    })

    it("não agenda o processamento se o vídeo não foi salvo", async () => {
      const scheduled: string[] = []
      const videoRepository = makeRepository()
      videoRepository.create = async () => {
        throw new Error("falha no banco")
      }
      const useCase = new CreateVideoUseCase({
        videoRepository,
        scheduleVideoProcessing: (videoId) => scheduled.push(videoId)
      })

      await assert.rejects(useCase.execute(new CreateVideoDTO({ url: "https://example.com/videos/abc123" })), {
        message: "falha no banco"
      })
      assert.deepEqual(scheduled, [])
    })
  })

  describe("GetVideoByIdUseCase", () => {
    it("devolve o vídeo do cache sem consultar o banco", async () => {
      const video = Video.create({ url: "https://example.com/videos/abc123" })
      const videoRepository = makeRepository()
      const calls = countFindById(videoRepository)
      const useCase = new GetVideoByIdUseCase({ videoRepository, videoCache: makeCache([video]) })

      const result = await useCase.execute(new GetVideoByIdDTO({ videoId: video.id }))

      assert.ok(result instanceof ReturnVideoDTO)
      assert.equal(result.id, video.id)
      assert.deepEqual(calls, [])
    })

    it("busca no banco quando não está no cache, grava no cache e devolve o vídeo", async () => {
      const video = Video.create({ url: "https://example.com/videos/abc123" })
      const videoRepository = makeRepository([video])
      const calls = countFindById(videoRepository)
      const videoCache = makeCache()
      const useCase = new GetVideoByIdUseCase({ videoRepository, videoCache })

      const result = await useCase.execute(new GetVideoByIdDTO({ videoId: video.id }))

      assert.ok(result instanceof ReturnVideoDTO)
      assert.equal(result.id, video.id)
      assert.deepEqual(calls, [video.id])
      assert.equal(videoCache.entries.get(video.id), video)
    })

    it("na segunda leitura usa o cache, sem voltar ao banco", async () => {
      const video = Video.create({ url: "https://example.com/videos/abc123" })
      const videoRepository = makeRepository([video])
      const calls = countFindById(videoRepository)
      const useCase = new GetVideoByIdUseCase({ videoRepository, videoCache: makeCache() })

      await useCase.execute(new GetVideoByIdDTO({ videoId: video.id }))
      await useCase.execute(new GetVideoByIdDTO({ videoId: video.id }))

      assert.deepEqual(calls, [video.id])
    })

    it("lança VideoNotFoundError se o vídeo não existe, sem gravar no cache", async () => {
      const videoCache = makeCache()
      const useCase = new GetVideoByIdUseCase({ videoRepository: makeRepository(), videoCache })

      await assert.rejects(useCase.execute(new GetVideoByIdDTO({ videoId: "inexistente" })), VideoNotFoundError)
      assert.equal(videoCache.entries.size, 0)
    })
  })

  describe("ListVideosUseCase", () => {
    it("devolve os vídeos como ReturnVideoDTO", async () => {
      const videos = [
        Video.create({ url: "https://example.com/videos/a" }),
        Video.create({ url: "https://example.com/videos/b" })
      ]
      const useCase = new ListVideosUseCase(makeRepository(videos))

      const result = await useCase.execute()

      assert.equal(result.length, 2)
      assert.ok(result.every((video) => video instanceof ReturnVideoDTO))
      assert.deepEqual(
        result.map((video) => video.id),
        videos.map((video) => video.id)
      )
    })
  })
})

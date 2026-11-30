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
import type { VideoRepository } from "#/modules/videos/infrastructure/storage/repository.ts"

function makeRepository(videos: Video[] = []): VideoRepository {
  return {
    list: async () => videos,
    findById: async (id) => videos.find((video) => video.id === id),
    create: async (video) => {
      videos.push(video)
      return video
    }
  }
}

describe("videos use cases", () => {
  describe("CreateVideoUseCase", () => {
    it("salva o vídeo e devolve um ReturnVideoDTO", async () => {
      const videos: Video[] = []
      const useCase = new CreateVideoUseCase(makeRepository(videos))

      const result = await useCase.execute(new CreateVideoDTO({ url: "https://example.com/videos/abc123" }))

      assert.ok(result instanceof ReturnVideoDTO)
      assert.ok(!(result instanceof Video))
      assert.equal(videos.length, 1)
      assert.equal(result.id, videos[0]?.id)
      assert.equal(result.url, "https://example.com/videos/abc123")
      assert.equal(result.externalId, "abc123")
    })
  })

  describe("GetVideoByIdUseCase", () => {
    it("devolve o vídeo como ReturnVideoDTO", async () => {
      const video = Video.create({ url: "https://example.com/videos/abc123" })
      const useCase = new GetVideoByIdUseCase(makeRepository([video]))

      const result = await useCase.execute(new GetVideoByIdDTO({ videoId: video.id }))

      assert.ok(result instanceof ReturnVideoDTO)
      assert.equal(result.id, video.id)
    })

    it("lança VideoNotFoundError se o vídeo não existe", async () => {
      const useCase = new GetVideoByIdUseCase(makeRepository())

      await assert.rejects(useCase.execute(new GetVideoByIdDTO({ videoId: "inexistente" })), VideoNotFoundError)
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

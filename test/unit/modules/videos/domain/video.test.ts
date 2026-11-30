import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { Video } from "#/modules/videos/domain/video.ts"

describe("Video", () => {
  describe("create", () => {
    it("gera id, extrai o identificador da plataforma e preenche os timestamps", () => {
      const video = Video.create({ url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })

      assert.ok(video.id.length > 0)
      assert.equal(video.url, "https://www.youtube.com/watch?v=dQw4w9WgXcQ")
      assert.equal(video.externalId, "dQw4w9WgXcQ")
      assert.ok(video.createdAt instanceof Date)
      assert.equal(video.updatedAt.getTime(), video.createdAt.getTime())
    })

    it("gera ids distintos a cada criação", () => {
      const url = "https://example.com/videos/abc123"
      assert.notEqual(Video.create({ url }).id, Video.create({ url }).id)
    })
  })

  describe("constructor", () => {
    it("reconstrói o vídeo com os valores informados", () => {
      const props = {
        id: "vid_1",
        url: "https://example.com/videos/abc123",
        externalId: "abc123",
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-02T00:00:00.000Z")
      }

      const video = new Video(props)

      assert.ok(video instanceof Video)
      assert.deepEqual({ ...video }, props)
    })
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import { toVideo } from "#/modules/videos/interfaces/http/mapper.ts"

describe("video.mapper", () => {
  describe("toVideo", () => {
    it("mapeia o DTO de saída para o formato da API", () => {
      const createdAt = new Date("2026-01-01T00:00:00.000Z")
      const updatedAt = new Date("2026-01-02T00:00:00.000Z")
      const video = new ReturnVideoDTO({
        id: "vid_1",
        url: "https://example.com/videos/abc123",
        externalId: "abc123",
        createdAt,
        updatedAt
      })

      assert.deepEqual(toVideo(video), {
        id: "vid_1",
        video_url: "https://example.com/videos/abc123",
        video_id: "abc123",
        created_at: createdAt,
        updated_at: updatedAt
      })
    })
  })
})

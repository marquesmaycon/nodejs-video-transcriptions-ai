import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { CreateVideoDTO } from "#/modules/videos/application/dto/create-video.dto.ts"
import { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import { Video } from "#/modules/videos/domain/video.ts"

describe("videos DTOs", () => {
  it("CreateVideoDTO guarda a url", () => {
    assert.equal(new CreateVideoDTO({ url: "https://example.com/v/1" }).url, "https://example.com/v/1")
  })

  it("GetVideoByIdDTO guarda o videoId", () => {
    assert.equal(new GetVideoByIdDTO({ videoId: "vid_1" }).videoId, "vid_1")
  })

  describe("ReturnVideoDTO.fromEntity", () => {
    it("converte a entidade num DTO, sem devolver a própria entidade", () => {
      const createdAt = new Date("2026-01-01T00:00:00.000Z")
      const updatedAt = new Date("2026-01-02T00:00:00.000Z")
      const video = new Video({
        id: "vid_1",
        url: "https://example.com/v/abc",
        externalId: "abc",
        createdAt,
        updatedAt
      })

      const dto = ReturnVideoDTO.fromEntity(video)

      assert.ok(dto instanceof ReturnVideoDTO)
      assert.ok(!(dto instanceof Video))
      assert.deepEqual(
        { ...dto },
        { id: "vid_1", url: "https://example.com/v/abc", externalId: "abc", createdAt, updatedAt }
      )
    })
  })
})

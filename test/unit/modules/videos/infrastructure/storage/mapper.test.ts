import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { Video } from "#/modules/videos/domain/video.ts"
import { toPersistence } from "#/modules/videos/infrastructure/storage/mapper.ts"
import type { VideoRow } from "#/modules/videos/infrastructure/storage/tables.ts"

const row: VideoRow = {
  id: "vid_1",
  video_url: "https://example.com/videos/abc123",
  video_id: "abc123",
  created_at: new Date("2026-01-01T00:00:00.000Z"),
  updated_at: new Date("2026-01-02T00:00:00.000Z")
}

describe("video storage mapper", () => {
  it("Video.toEntity converte a linha na entidade", () => {
    const video = Video.toEntity(row)

    assert.ok(video instanceof Video)
    assert.equal(video.id, "vid_1")
    assert.equal(video.url, row.video_url)
    assert.equal(video.externalId, row.video_id)
    assert.equal(video.createdAt, row.created_at)
    assert.equal(video.updatedAt, row.updated_at)
  })

  it("toPersistence faz o caminho inverso de toEntity", () => {
    assert.deepEqual(toPersistence(Video.toEntity(row)), row)
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import type { Video } from "#/modules/videos/infrastructure/storage/table.ts"
import { buildVideoValues, toVideo } from "#/modules/videos/mapper.ts"

describe("video.mapper", () => {
  describe("buildVideoValues", () => {
    it("monta os valores de inserção com a URL e o ID extraído", () => {
      assert.deepEqual(buildVideoValues("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), {
        video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        video_id: "dQw4w9WgXcQ"
      })
    })
  })

  describe("toVideo", () => {
    it("mapeia a linha do banco para o formato da API", () => {
      const created_at = new Date("2026-01-01T00:00:00.000Z")
      const updated_at = new Date("2026-01-02T00:00:00.000Z")
      const row: Video = {
        id: "vid_1",
        video_url: "https://example.com/videos/abc123",
        video_id: "abc123",
        created_at,
        updated_at
      }

      assert.deepEqual(toVideo(row), {
        id: "vid_1",
        video_url: "https://example.com/videos/abc123",
        video_id: "abc123",
        created_at,
        updated_at
      })
    })

    it("não vaza colunas extras da linha", () => {
      const row = {
        id: "vid_1",
        video_url: "https://example.com/videos/abc123",
        video_id: "abc123",
        created_at: new Date(),
        updated_at: new Date(),
        coluna_interna: "segredo"
      } as Video

      assert.ok(!("coluna_interna" in toVideo(row)))
    })
  })
})

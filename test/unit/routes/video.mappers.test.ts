import assert from "node:assert/strict"
import { describe, it } from "node:test"

import type { Video } from "../../../src/db/schema.ts"
import { buildVideoValues, toVideoV2, videoNotFoundResponse } from "../../../src/routes/video.mappers.ts"

describe("video.mappers", () => {
  describe("buildVideoValues", () => {
    it("monta os valores de inserção com a URL e o ID extraído", () => {
      assert.deepEqual(buildVideoValues("https://www.youtube.com/watch?v=dQw4w9WgXcQ"), {
        video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
        video_id: "dQw4w9WgXcQ"
      })
    })
  })

  describe("toVideoV2", () => {
    it("mapeia a linha do banco para o formato da API v2", () => {
      const created_at = new Date("2026-01-01T00:00:00.000Z")
      const updated_at = new Date("2026-01-02T00:00:00.000Z")
      const row: Video = {
        id: "vid_1",
        video_url: "https://example.com/videos/abc123",
        video_id: "abc123",
        created_at,
        updated_at
      }

      assert.deepEqual(toVideoV2(row), {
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

      assert.ok(!("coluna_interna" in toVideoV2(row)))
    })
  })

  describe("videoNotFoundResponse", () => {
    it("segue o formato padrão de erro 404", () => {
      assert.deepEqual(videoNotFoundResponse, {
        error: "NOT_FOUND",
        message: "Vídeo não encontrado.",
        statusCode: 404
      })
    })
  })
})

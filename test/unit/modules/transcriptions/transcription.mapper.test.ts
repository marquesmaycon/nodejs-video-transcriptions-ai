import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { toVideoTranscription } from "#/modules/transcriptions/transcription.mapper.ts"
import type { VideoTranscription } from "#/modules/transcriptions/transcription.table.ts"

describe("video-transcription.mapper", () => {
  describe("toVideoTranscription", () => {
    it("mapeia a linha do banco para o formato da API", () => {
      const created_at = new Date("2026-01-01T00:00:00.000Z")
      const updated_at = new Date("2026-01-02T00:00:00.000Z")
      const segments = [{ start_seconds: 0, text: "Olá." }]
      const row: VideoTranscription = {
        id: "tr_1",
        video_id: "vid_1",
        content: "Olá.",
        segments,
        created_at,
        updated_at
      }

      assert.deepEqual(toVideoTranscription(row), {
        id: "tr_1",
        video_id: "vid_1",
        content: "Olá.",
        segments,
        created_at,
        updated_at
      })
    })

    it("não vaza colunas extras da linha", () => {
      const row = {
        id: "tr_1",
        video_id: "vid_1",
        content: "Olá.",
        segments: null,
        created_at: new Date(),
        updated_at: new Date(),
        coluna_interna: "segredo"
      } as VideoTranscription

      assert.ok(!("coluna_interna" in toVideoTranscription(row)))
    })
  })
})

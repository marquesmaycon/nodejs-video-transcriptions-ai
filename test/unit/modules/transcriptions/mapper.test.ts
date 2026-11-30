import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { Transcription } from "#/modules/transcriptions/domain/transcription.ts"
import { toVideoTranscription } from "#/modules/transcriptions/mapper.ts"

describe("video-transcription.mapper", () => {
  describe("toVideoTranscription", () => {
    it("mapeia a entidade para o formato da API", () => {
      const createdAt = new Date("2026-01-01T00:00:00.000Z")
      const updatedAt = new Date("2026-01-02T00:00:00.000Z")
      const segments = [{ start_seconds: 0, text: "Olá." }]
      const transcription = new Transcription({
        id: "tr_1",
        videoId: "vid_1",
        content: "Olá.",
        segments,
        createdAt,
        updatedAt
      })

      assert.deepEqual(toVideoTranscription(transcription), {
        id: "tr_1",
        video_id: "vid_1",
        content: "Olá.",
        segments,
        created_at: createdAt,
        updated_at: updatedAt
      })
    })
  })
})

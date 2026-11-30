import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { ReturnTranscriptionDTO } from "#/modules/transcriptions/application/dto/return-transcription.dto.ts"
import { TranscriptionSegmentDTO } from "#/modules/transcriptions/application/dto/transcription-segment.dto.ts"
import { toVideoTranscription } from "#/modules/transcriptions/interfaces/http/mapper.ts"

const createdAt = new Date("2026-01-01T00:00:00.000Z")
const updatedAt = new Date("2026-01-02T00:00:00.000Z")

function makeTranscription(segments: TranscriptionSegmentDTO[] | null) {
  return new ReturnTranscriptionDTO({ id: "tr_1", videoId: "vid_1", content: "Olá.", segments, createdAt, updatedAt })
}

describe("video-transcription.mapper", () => {
  describe("toVideoTranscription", () => {
    it("mapeia o DTO de saída para o formato da API, com segmentos em snake_case", () => {
      const transcription = makeTranscription([new TranscriptionSegmentDTO({ startSeconds: 42, text: "Olá." })])

      assert.deepEqual(toVideoTranscription(transcription), {
        id: "tr_1",
        video_id: "vid_1",
        content: "Olá.",
        segments: [{ start_seconds: 42, text: "Olá." }],
        created_at: createdAt,
        updated_at: updatedAt
      })
    })

    it("mantém segments null em transcrições antigas, sem tempos", () => {
      assert.equal(toVideoTranscription(makeTranscription(null)).segments, null)
    })
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { Transcription } from "#/modules/transcriptions/domain/transcription.ts"
import { toPersistence } from "#/modules/transcriptions/infrastructure/storage/mapper.ts"
import type { TranscriptionRow } from "#/modules/transcriptions/infrastructure/storage/tables.ts"

const row: TranscriptionRow = {
  id: "tr_1",
  video_id: "vid_1",
  content: "Olá.",
  segments: [{ start_seconds: 0, text: "Olá." }],
  created_at: new Date("2026-01-01T00:00:00.000Z"),
  updated_at: new Date("2026-01-02T00:00:00.000Z")
}

describe("transcription storage mapper", () => {
  it("Transcription.toEntity converte a linha na entidade", () => {
    const transcription = Transcription.toEntity(row)

    assert.ok(transcription instanceof Transcription)
    assert.equal(transcription.id, row.id)
    assert.equal(transcription.videoId, row.video_id)
    assert.equal(transcription.content, row.content)
    assert.deepEqual(transcription.segments, row.segments)
    assert.equal(transcription.createdAt, row.created_at)
    assert.equal(transcription.updatedAt, row.updated_at)
  })

  it("toPersistence faz o caminho inverso de toEntity", () => {
    assert.deepEqual(toPersistence(Transcription.toEntity(row)), row)
  })
})

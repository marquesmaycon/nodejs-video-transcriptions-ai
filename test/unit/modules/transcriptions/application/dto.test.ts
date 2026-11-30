import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { CreateVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/create-video-transcription.dto.ts"
import { DeleteVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/delete-video-transcription.dto.ts"
import { GetVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/get-video-transcription.dto.ts"
import { ReturnTranscriptionDTO } from "#/modules/transcriptions/application/dto/return-transcription.dto.ts"
import { TranscriptionSegmentDTO } from "#/modules/transcriptions/application/dto/transcription-segment.dto.ts"
import { Transcription } from "#/modules/transcriptions/domain/transcription.ts"

const createdAt = new Date("2026-01-01T00:00:00.000Z")
const updatedAt = new Date("2026-01-02T00:00:00.000Z")

describe("transcriptions DTOs", () => {
  it("DTOs de entrada guardam o videoId", () => {
    assert.equal(new CreateVideoTranscriptionDTO({ videoId: "vid_1" }).videoId, "vid_1")
    assert.equal(new GetVideoTranscriptionDTO({ videoId: "vid_2" }).videoId, "vid_2")
    assert.equal(new DeleteVideoTranscriptionDTO({ videoId: "vid_3" }).videoId, "vid_3")
  })

  it("TranscriptionSegmentDTO.fromDomain converte start_seconds em startSeconds", () => {
    const dto = TranscriptionSegmentDTO.fromDomain({ start_seconds: 42, text: "Olá." })

    assert.ok(dto instanceof TranscriptionSegmentDTO)
    assert.deepEqual({ ...dto }, { startSeconds: 42, text: "Olá." })
  })

  describe("ReturnTranscriptionDTO.fromEntity", () => {
    it("converte a entidade e os segmentos em DTOs", () => {
      const segments = [{ start_seconds: 0, text: "Olá." }]
      const transcription = new Transcription({
        id: "tr_1",
        videoId: "vid_1",
        content: "Olá.",
        segments,
        createdAt,
        updatedAt
      })

      const dto = ReturnTranscriptionDTO.fromEntity(transcription)

      assert.ok(dto instanceof ReturnTranscriptionDTO)
      assert.ok(!(dto instanceof Transcription))
      assert.equal(dto.id, "tr_1")
      assert.equal(dto.videoId, "vid_1")
      assert.equal(dto.content, "Olá.")
      assert.equal(dto.createdAt, createdAt)
      assert.equal(dto.updatedAt, updatedAt)
      assert.ok(dto.segments?.every((segment) => segment instanceof TranscriptionSegmentDTO))
      assert.deepEqual(
        dto.segments?.map((segment) => ({ ...segment })),
        [{ startSeconds: 0, text: "Olá." }]
      )
      assert.notEqual(dto.segments?.[0], segments[0])
    })

    it("mantém segments null em transcrições antigas, sem tempos", () => {
      const transcription = new Transcription({
        id: "tr_1",
        videoId: "vid_1",
        content: "Olá.",
        segments: null,
        createdAt,
        updatedAt
      })

      assert.equal(ReturnTranscriptionDTO.fromEntity(transcription).segments, null)
    })
  })
})

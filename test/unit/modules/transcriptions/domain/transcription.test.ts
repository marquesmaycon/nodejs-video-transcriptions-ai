import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { Transcription } from "#/modules/transcriptions/domain/transcription.ts"

describe("Transcription", () => {
  describe("create", () => {
    it("gera id e timestamps e guarda o conteúdo gerado", () => {
      const segments = [{ start_seconds: 0, text: "Olá." }]
      const transcription = Transcription.create({ videoId: "vid_1", content: "Olá.", segments })

      assert.ok(transcription.id.length > 0)
      assert.equal(transcription.videoId, "vid_1")
      assert.equal(transcription.content, "Olá.")
      assert.deepEqual(transcription.segments, segments)
      assert.equal(transcription.updatedAt.getTime(), transcription.createdAt.getTime())
    })
  })

  describe("constructor", () => {
    it("aceita transcrições antigas, sem segmentos", () => {
      const transcription = new Transcription({
        id: "tr_1",
        videoId: "vid_1",
        content: "Texto antigo.",
        segments: null,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-01T00:00:00.000Z")
      })

      assert.equal(transcription.id, "tr_1")
      assert.equal(transcription.segments, null)
    })
  })

  describe("regenerate", () => {
    it("substitui conteúdo e segmentos e renova updatedAt, mantendo id e createdAt", () => {
      const createdAt = new Date("2026-01-01T00:00:00.000Z")
      const transcription = new Transcription({
        id: "tr_1",
        videoId: "vid_1",
        content: "Texto antigo.",
        segments: null,
        createdAt,
        updatedAt: createdAt
      })
      const segments = [{ start_seconds: 0, text: "Novo." }]

      transcription.regenerate({ content: "Novo.", segments })

      assert.equal(transcription.id, "tr_1")
      assert.equal(transcription.createdAt, createdAt)
      assert.equal(transcription.content, "Novo.")
      assert.deepEqual(transcription.segments, segments)
      assert.ok(transcription.updatedAt.getTime() > createdAt.getTime())
    })
  })
})

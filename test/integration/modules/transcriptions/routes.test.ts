import assert from "node:assert/strict"
import { after, afterEach, before, beforeEach, describe, it, mock } from "node:test"

import { eq } from "drizzle-orm"

import { createTestApp, type TestApp } from "../../../helpers/app.ts"
import { closeDatabase, insertTranscription, insertVideo, resetDatabase } from "../../../helpers/database.ts"
import { TranscriptionGenerationError } from "#/modules/transcriptions/infrastructure/ai/errors.ts"
import { videoTranscriptionService } from "#/modules/transcriptions/infrastructure/ai/service.ts"
import { videoTranscriptions } from "#/modules/transcriptions/infrastructure/storage/tables.ts"
import { db } from "#/shared/database/client.ts"

const route = (id: string) => `/api/v2/videos/${id}/transcriptions`

const generated = (text: string) => ({ content: text, segments: [{ start_seconds: 0, text }] })

describe("rotas de transcrição de vídeos (integração)", () => {
  let app: TestApp

  before(async () => {
    app = await createTestApp()
  })

  beforeEach(async () => {
    await resetDatabase()
  })

  afterEach(() => {
    mock.restoreAll()
  })

  after(async () => {
    await app.close()
    await closeDatabase()
  })

  describe("POST /api/v2/videos/:id/transcriptions", () => {
    it("gera a transcrição com a URL do vídeo, persiste os segmentos e retorna 201", async () => {
      const video = await insertVideo({ video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })
      const generate = mock.method(videoTranscriptionService, "generate", async () => generated("Olá, mundo."))

      const response = await app.inject({ method: "POST", url: route(video.id) })

      assert.equal(response.statusCode, 201)
      assert.equal(generate.mock.callCount(), 1)
      assert.deepEqual(generate.mock.calls[0]?.arguments, ["https://www.youtube.com/watch?v=dQw4w9WgXcQ"])

      const rows = await db.select().from(videoTranscriptions).where(eq(videoTranscriptions.video_id, video.id))
      assert.equal(rows.length, 1)
      const [row] = rows
      assert.ok(row)
      assert.equal(row.content, "Olá, mundo.")
      assert.deepEqual(row.segments, [{ start_seconds: 0, text: "Olá, mundo." }])

      assert.deepEqual(response.json(), {
        id: row.id,
        video_id: video.id,
        content: "Olá, mundo.",
        segments: [{ start_seconds: 0, text: "Olá, mundo." }],
        created_at: row.created_at.toISOString(),
        updated_at: row.updated_at.toISOString()
      })
    })

    it("retorna 409 sem chamar a IA quando o vídeo já possui transcrição", async () => {
      const video = await insertVideo()
      await insertTranscription({ video_id: video.id })
      const generate = mock.method(videoTranscriptionService, "generate", async () => generated("nova"))

      const response = await app.inject({ method: "POST", url: route(video.id) })

      assert.equal(response.statusCode, 409)
      assert.deepEqual(response.json(), {
        error: "CONFLICT",
        message: "Este vídeo já possui uma transcrição.",
        statusCode: 409
      })
      assert.equal(generate.mock.callCount(), 0)
    })

    it("retorna 409 quando outra transcrição é salva durante a geração (constraint UNIQUE)", async () => {
      const video = await insertVideo()
      mock.method(videoTranscriptionService, "generate", async () => {
        await insertTranscription({ video_id: video.id, content: "concorrente" })
        return generated("atrasada")
      })

      const response = await app.inject({ method: "POST", url: route(video.id) })

      assert.equal(response.statusCode, 409)
      const rows = await db.select().from(videoTranscriptions).where(eq(videoTranscriptions.video_id, video.id))
      assert.deepEqual(
        rows.map((row) => row.content),
        ["concorrente"]
      )
    })

    it("retorna 404 sem chamar a IA para um vídeo inexistente", async () => {
      const generate = mock.method(videoTranscriptionService, "generate", async () => generated("x"))

      const response = await app.inject({ method: "POST", url: route("inexistente") })

      assert.equal(response.statusCode, 404)
      assert.equal(response.json().message, "Vídeo não encontrado.")
      assert.equal(generate.mock.callCount(), 0)
    })

    it("retorna 502 e não persiste nada quando a geração falha", async () => {
      const video = await insertVideo()
      mock.method(videoTranscriptionService, "generate", async () => {
        throw new TranscriptionGenerationError("Falha ao gerar a transcrição do vídeo.")
      })

      const response = await app.inject({ method: "POST", url: route(video.id) })

      assert.equal(response.statusCode, 502)
      assert.deepEqual(response.json(), {
        error: "TRANSCRIPTION_FAILED",
        message: "Falha ao gerar a transcrição do vídeo.",
        statusCode: 502
      })
      const rows = await db.select().from(videoTranscriptions)
      assert.equal(rows.length, 0)
    })
  })

  describe("GET /api/v2/videos/:id/transcriptions", () => {
    it("retorna a transcrição do vídeo", async () => {
      const video = await insertVideo()
      const transcription = await insertTranscription({ video_id: video.id, content: "Conteúdo." })

      const response = await app.inject({ method: "GET", url: route(video.id) })

      assert.equal(response.statusCode, 200)
      assert.deepEqual(response.json(), {
        id: transcription.id,
        video_id: video.id,
        content: "Conteúdo.",
        segments: transcription.segments,
        created_at: transcription.created_at.toISOString(),
        updated_at: transcription.updated_at.toISOString()
      })
    })

    it("retorna segments null para transcrições antigas, sem tempos", async () => {
      const video = await insertVideo()
      await insertTranscription({ video_id: video.id, segments: null })

      const response = await app.inject({ method: "GET", url: route(video.id) })

      assert.equal(response.statusCode, 200)
      assert.equal(response.json().segments, null)
    })

    it("retorna 404 quando o vídeo não possui transcrição", async () => {
      const video = await insertVideo()

      const response = await app.inject({ method: "GET", url: route(video.id) })

      assert.equal(response.statusCode, 404)
      assert.equal(response.json().message, "Transcrição não encontrada para este vídeo.")
    })

    it("retorna 404 para um vídeo inexistente", async () => {
      const response = await app.inject({ method: "GET", url: route("inexistente") })

      assert.equal(response.statusCode, 404)
      assert.equal(response.json().message, "Vídeo não encontrado.")
    })
  })

  describe("DELETE /api/v2/videos/:id/transcriptions", () => {
    it("apaga a transcrição e retorna 204", async () => {
      const video = await insertVideo()
      await insertTranscription({ video_id: video.id })

      const response = await app.inject({ method: "DELETE", url: route(video.id) })

      assert.equal(response.statusCode, 204)
      assert.equal(response.body, "")
      const rows = await db.select().from(videoTranscriptions)
      assert.equal(rows.length, 0)
    })

    it("retorna 404 quando o vídeo não possui transcrição", async () => {
      const video = await insertVideo()

      const response = await app.inject({ method: "DELETE", url: route(video.id) })

      assert.equal(response.statusCode, 404)
      assert.equal(response.json().message, "Transcrição não encontrada para este vídeo.")
    })

    it("retorna 404 para um vídeo inexistente", async () => {
      const response = await app.inject({ method: "DELETE", url: route("inexistente") })

      assert.equal(response.statusCode, 404)
      assert.equal(response.json().message, "Vídeo não encontrado.")
    })
  })
})

import assert from "node:assert/strict"
import { after, afterEach, before, beforeEach, describe, it, mock } from "node:test"

import { eq } from "drizzle-orm"

import { createTestApp, type TestApp } from "../../../helpers/app.ts"
import {
  closeDatabase,
  insertChapter,
  insertTranscription,
  insertVideo,
  resetDatabase,
  sampleSegments
} from "../../../helpers/database.ts"
import type { GeneratedChapter } from "#/modules/chapters/domain/generated-chapter.ts"
import { ChaptersGenerationError } from "#/modules/chapters/infrastructure/ai/errors.ts"
import { videoChapterService } from "#/modules/chapters/infrastructure/ai/service.ts"
import { videoChapters } from "#/modules/chapters/infrastructure/storage/tables.ts"
import { TranscriptionGenerationError } from "#/modules/transcriptions/infrastructure/ai/errors.ts"
import { videoTranscriptionService } from "#/modules/transcriptions/infrastructure/ai/service.ts"
import { videoTranscriptions } from "#/modules/transcriptions/infrastructure/storage/tables.ts"
import { db } from "#/shared/database/client.ts"

const route = (id: string) => `/api/v2/videos/${id}/chapters`

const generatedChapters: GeneratedChapter[] = [
  { position: 0, title: "Introdução", summary: "Apresentação do curso.", start_seconds: 0 },
  { position: 1, title: "Instalação", summary: "Instalando o Node.js.", start_seconds: 45 },
  { position: 2, title: "Resumo", summary: "Recapitulação do conteúdo.", start_seconds: 130 }
]

/** Transcrição simulada, como se viesse do agente de transcrição. */
const simulatedTranscription = { content: sampleSegments.map((s) => s.text).join("\n\n"), segments: sampleSegments }

describe("rotas de capítulos de vídeos (integração)", () => {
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

  describe("POST /api/v2/videos/:id/chapters", () => {
    it("usa a transcrição existente, gera os capítulos, persiste e retorna 201", async () => {
      const video = await insertVideo()
      await insertTranscription({ video_id: video.id })
      const generateTranscription = mock.method(
        videoTranscriptionService,
        "generate",
        async () => simulatedTranscription
      )
      const generateChapters = mock.method(videoChapterService, "generate", async () => generatedChapters)

      const response = await app.inject({ method: "POST", url: route(video.id) })

      assert.equal(response.statusCode, 201)
      assert.equal(generateTranscription.mock.callCount(), 0)
      assert.equal(generateChapters.mock.callCount(), 1)
      assert.deepEqual(generateChapters.mock.calls[0]?.arguments, [sampleSegments])

      const body = response.json()
      assert.deepEqual(
        body.map((chapter: { position: number; title: string; start_seconds: number; start_time: string }) => [
          chapter.position,
          chapter.title,
          chapter.start_seconds,
          chapter.start_time
        ]),
        [
          [0, "Introdução", 0, "00:00"],
          [1, "Instalação", 45, "00:45"],
          [2, "Resumo", 130, "02:10"]
        ]
      )
      assert.ok(body.every((chapter: { video_id: string }) => chapter.video_id === video.id))

      const rows = await db
        .select()
        .from(videoChapters)
        .where(eq(videoChapters.video_id, video.id))
        .orderBy(videoChapters.position)
      assert.equal(rows.length, 3)
      assert.deepEqual(
        body,
        rows.map((row, index) => ({
          id: row.id,
          video_id: row.video_id,
          position: row.position,
          title: row.title,
          summary: row.summary,
          start_seconds: row.start_seconds,
          start_time: ["00:00", "00:45", "02:10"][index],
          created_at: row.created_at.toISOString(),
          updated_at: row.updated_at.toISOString()
        }))
      )
    })

    it("gera e salva a transcrição simulada quando o vídeo ainda não tem uma", async () => {
      const video = await insertVideo({ video_url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })
      const generateTranscription = mock.method(
        videoTranscriptionService,
        "generate",
        async () => simulatedTranscription
      )
      const generateChapters = mock.method(videoChapterService, "generate", async () => generatedChapters)

      const response = await app.inject({ method: "POST", url: route(video.id) })

      assert.equal(response.statusCode, 201)
      assert.deepEqual(generateTranscription.mock.calls[0]?.arguments, ["https://www.youtube.com/watch?v=dQw4w9WgXcQ"])
      assert.deepEqual(generateChapters.mock.calls[0]?.arguments, [sampleSegments])

      const [transcription] = await db
        .select()
        .from(videoTranscriptions)
        .where(eq(videoTranscriptions.video_id, video.id))
      assert.equal(transcription?.content, simulatedTranscription.content)
      assert.deepEqual(transcription?.segments, sampleSegments)
    })

    it("regera e atualiza a transcrição antiga, sem tempos, antes de gerar os capítulos", async () => {
      const video = await insertVideo()
      const legacy = await insertTranscription({ video_id: video.id, content: "Texto antigo.", segments: null })
      const generateTranscription = mock.method(
        videoTranscriptionService,
        "generate",
        async () => simulatedTranscription
      )
      mock.method(videoChapterService, "generate", async () => generatedChapters)

      const response = await app.inject({ method: "POST", url: route(video.id) })

      assert.equal(response.statusCode, 201)
      assert.equal(generateTranscription.mock.callCount(), 1)

      const rows = await db.select().from(videoTranscriptions).where(eq(videoTranscriptions.video_id, video.id))
      assert.equal(rows.length, 1)
      assert.equal(rows[0]?.id, legacy.id)
      assert.equal(rows[0]?.content, simulatedTranscription.content)
      assert.deepEqual(rows[0]?.segments, sampleSegments)
      assert.ok((rows[0]?.updated_at.getTime() ?? 0) > legacy.updated_at.getTime())
    })

    it("retorna 409 sem chamar a IA quando o vídeo já possui capítulos", async () => {
      const video = await insertVideo()
      await insertChapter({ video_id: video.id })
      const generateTranscription = mock.method(
        videoTranscriptionService,
        "generate",
        async () => simulatedTranscription
      )
      const generateChapters = mock.method(videoChapterService, "generate", async () => generatedChapters)

      const response = await app.inject({ method: "POST", url: route(video.id) })

      assert.equal(response.statusCode, 409)
      assert.deepEqual(response.json(), {
        error: "CONFLICT",
        message: "Este vídeo já possui capítulos.",
        statusCode: 409
      })
      assert.equal(generateTranscription.mock.callCount(), 0)
      assert.equal(generateChapters.mock.callCount(), 0)
    })

    it("retorna 409 quando outros capítulos são salvos durante a geração (constraint UNIQUE)", async () => {
      const video = await insertVideo()
      await insertTranscription({ video_id: video.id })
      mock.method(videoChapterService, "generate", async () => {
        await insertChapter({ video_id: video.id, title: "Concorrente" })
        return generatedChapters
      })

      const response = await app.inject({ method: "POST", url: route(video.id) })

      assert.equal(response.statusCode, 409)
      const rows = await db.select().from(videoChapters).where(eq(videoChapters.video_id, video.id))
      assert.deepEqual(
        rows.map((row) => row.title),
        ["Concorrente"]
      )
    })

    it("retorna 404 sem chamar a IA para um vídeo inexistente", async () => {
      const generateChapters = mock.method(videoChapterService, "generate", async () => generatedChapters)

      const response = await app.inject({ method: "POST", url: route("inexistente") })

      assert.equal(response.statusCode, 404)
      assert.equal(response.json().message, "Vídeo não encontrado.")
      assert.equal(generateChapters.mock.callCount(), 0)
    })

    it("retorna 502 TRANSCRIPTION_FAILED e não gera capítulos quando a transcrição falha", async () => {
      const video = await insertVideo()
      mock.method(videoTranscriptionService, "generate", async () => {
        throw new TranscriptionGenerationError("Falha ao gerar a transcrição do vídeo.")
      })
      const generateChapters = mock.method(videoChapterService, "generate", async () => generatedChapters)

      const response = await app.inject({ method: "POST", url: route(video.id) })

      assert.equal(response.statusCode, 502)
      assert.deepEqual(response.json(), {
        error: "TRANSCRIPTION_FAILED",
        message: "Falha ao gerar a transcrição do vídeo.",
        statusCode: 502
      })
      assert.equal(generateChapters.mock.callCount(), 0)
      assert.equal((await db.select().from(videoChapters)).length, 0)
    })

    it("retorna 502 CHAPTERS_FAILED e não persiste capítulos quando a geração falha", async () => {
      const video = await insertVideo()
      mock.method(videoTranscriptionService, "generate", async () => simulatedTranscription)
      mock.method(videoChapterService, "generate", async () => {
        throw new ChaptersGenerationError("Falha ao gerar os capítulos do vídeo.")
      })

      const response = await app.inject({ method: "POST", url: route(video.id) })

      assert.equal(response.statusCode, 502)
      assert.deepEqual(response.json(), {
        error: "CHAPTERS_FAILED",
        message: "Falha ao gerar os capítulos do vídeo.",
        statusCode: 502
      })
      assert.equal((await db.select().from(videoChapters)).length, 0)
      // A transcrição gerada continua salva para não repetir a etapa mais cara
      assert.equal((await db.select().from(videoTranscriptions)).length, 1)
    })
  })

  describe("GET /api/v2/videos/:id/chapters", () => {
    it("lista os capítulos do vídeo ordenados por posição", async () => {
      const video = await insertVideo()
      const second = await insertChapter({ video_id: video.id, position: 1, title: "Instalação", start_seconds: 45 })
      const first = await insertChapter({ video_id: video.id, position: 0, title: "Introdução", start_seconds: 0 })

      const response = await app.inject({ method: "GET", url: route(video.id) })

      assert.equal(response.statusCode, 200)
      assert.deepEqual(response.json(), [
        {
          id: first.id,
          video_id: video.id,
          position: 0,
          title: "Introdução",
          summary: first.summary,
          start_seconds: 0,
          start_time: "00:00",
          created_at: first.created_at.toISOString(),
          updated_at: first.updated_at.toISOString()
        },
        {
          id: second.id,
          video_id: video.id,
          position: 1,
          title: "Instalação",
          summary: second.summary,
          start_seconds: 45,
          start_time: "00:45",
          created_at: second.created_at.toISOString(),
          updated_at: second.updated_at.toISOString()
        }
      ])
    })

    it("retorna lista vazia quando o vídeo não possui capítulos", async () => {
      const video = await insertVideo()

      const response = await app.inject({ method: "GET", url: route(video.id) })

      assert.equal(response.statusCode, 200)
      assert.deepEqual(response.json(), [])
    })

    it("retorna 404 para um vídeo inexistente", async () => {
      const response = await app.inject({ method: "GET", url: route("inexistente") })

      assert.equal(response.statusCode, 404)
      assert.equal(response.json().message, "Vídeo não encontrado.")
    })
  })

  describe("DELETE /api/v2/videos/:id/chapters", () => {
    it("apaga todos os capítulos do vídeo e retorna 204", async () => {
      const video = await insertVideo()
      const other = await insertVideo()
      await insertChapter({ video_id: video.id, position: 0 })
      await insertChapter({ video_id: video.id, position: 1, start_seconds: 45 })
      await insertChapter({ video_id: other.id })

      const response = await app.inject({ method: "DELETE", url: route(video.id) })

      assert.equal(response.statusCode, 204)
      assert.equal(response.body, "")
      const rows = await db.select().from(videoChapters)
      assert.deepEqual(
        rows.map((row) => row.video_id),
        [other.id]
      )
    })

    it("retorna 404 quando o vídeo não possui capítulos", async () => {
      const video = await insertVideo()

      const response = await app.inject({ method: "DELETE", url: route(video.id) })

      assert.equal(response.statusCode, 404)
      assert.equal(response.json().message, "Capítulos não encontrados para este vídeo.")
    })

    it("retorna 404 para um vídeo inexistente", async () => {
      const response = await app.inject({ method: "DELETE", url: route("inexistente") })

      assert.equal(response.statusCode, 404)
      assert.equal(response.json().message, "Vídeo não encontrado.")
    })
  })
})

import assert from "node:assert/strict"
import { after, afterEach, before, beforeEach, describe, it, mock } from "node:test"

import type { Worker } from "bullmq"

import { mockChaptersAgent, mockTranscriptionAgent } from "../helpers/agents.ts"
import { createTestApp, type TestApp } from "../helpers/app.ts"
import { type AuthenticatedInject, authenticatedInject } from "../helpers/auth.ts"
import { closeDatabase, resetDatabase } from "../helpers/database.ts"
import { sampleSegments } from "../helpers/fixtures.ts"
import { waitUntil } from "../helpers/wait.ts"
import { buildWorkers } from "#/jobs.ts"

describe("processamento de vídeos em background (e2e)", () => {
  let app: TestApp
  let inject: AuthenticatedInject
  let workers: Worker[]

  before(async () => {
    app = await createTestApp()
    // Limpa antes de subir os workers: jobs deixados por outros arquivos de teste não podem ser consumidos aqui
    await resetDatabase()
    workers = buildWorkers()
  })

  beforeEach(async () => {
    await resetDatabase()
    inject = await authenticatedInject(app)
  })

  afterEach(() => {
    mock.restoreAll()
  })

  after(async () => {
    await Promise.all(workers.map((worker) => worker.close()))
    await app.close()
    await closeDatabase()
  })

  it("gera a transcrição e os capítulos depois do cadastro, respondendo 404 / lista vazia enquanto processa", async () => {
    // Segura a transcrição até as leituras "durante o processamento" serem feitas
    let releaseTranscription = () => {}
    const transcriptionGate = new Promise<void>((resolve) => {
      releaseTranscription = resolve
    })
    const generateTranscription = mockTranscriptionAgent(async () => {
      await transcriptionGate
      return sampleSegments
    })
    const generateChapters = mockChaptersAgent([
      { title: "Introdução", summary: "Apresentação do curso.", start_seconds: 0 },
      { title: "Instalação", summary: "Instalando o Node.js.", start_seconds: 45 }
    ])

    const created = await inject({
      method: "POST",
      url: "/api/v2/videos",
      payload: { url: "https://example.com/videos/aula-01.mp4" }
    })
    assert.equal(created.statusCode, 201)
    const videoId = created.json().id

    // O cadastro respondeu sem esperar a IA: nada foi gerado ainda
    const pendingTranscription = await inject({ method: "GET", url: `/api/v2/videos/${videoId}/transcriptions` })
    assert.equal(pendingTranscription.statusCode, 404)
    const pendingChapters = await inject({ method: "GET", url: `/api/v2/videos/${videoId}/chapters` })
    assert.equal(pendingChapters.statusCode, 200)
    assert.deepEqual(pendingChapters.json(), [])

    releaseTranscription()
    await waitUntil(async () => {
      const response = await inject({ method: "GET", url: `/api/v2/videos/${videoId}/chapters` })
      return response.json().length > 0
    })

    const transcription = await inject({ method: "GET", url: `/api/v2/videos/${videoId}/transcriptions` })
    assert.equal(transcription.statusCode, 200)
    assert.equal(transcription.json().video_id, videoId)
    assert.deepEqual(transcription.json().segments, sampleSegments)

    const chapters = await inject({ method: "GET", url: `/api/v2/videos/${videoId}/chapters` })
    assert.equal(chapters.statusCode, 200)
    assert.deepEqual(
      chapters
        .json()
        .map((chapter: { position: number; title: string; start_time: string }) => [
          chapter.position,
          chapter.title,
          chapter.start_time
        ]),
      [
        [0, "Introdução", "00:00"],
        [1, "Instalação", "00:45"]
      ]
    )

    // Uma geração de cada: as leituras só consultam o banco
    assert.equal(generateTranscription.mock.callCount(), 1)
    assert.equal(generateChapters.mock.callCount(), 1)
  })
})

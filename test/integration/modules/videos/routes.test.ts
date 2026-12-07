import assert from "node:assert/strict"
import { after, before, beforeEach, describe, it } from "node:test"

import { eq } from "drizzle-orm"

import { createTestApp, type TestApp } from "../../../helpers/app.ts"
import { type AuthenticatedInject, authenticatedInject } from "../../../helpers/auth.ts"
import { closeDatabase, insertVideo, resetDatabase } from "../../../helpers/database.ts"
import { listWaitingVideoJobs, videoProcessingQueue } from "../../../helpers/queue.ts"
import { waitUntil } from "../../../helpers/wait.ts"
import { VIDEO_CACHE_TTL_SECONDS } from "#/modules/videos/infrastructure/storage/cache.redis.ts"
import { videos } from "#/modules/videos/infrastructure/storage/tables.ts"
import { redis } from "#/shared/cache/client.ts"
import { db } from "#/shared/database/client.ts"

describe("rotas de vídeos (integração)", () => {
  let app: TestApp
  let inject: AuthenticatedInject

  before(async () => {
    app = await createTestApp()
  })

  beforeEach(async () => {
    await resetDatabase()
    inject = await authenticatedInject(app)
  })

  after(async () => {
    await app.close()
    await videoProcessingQueue.close()
    await closeDatabase()
  })

  describe("POST /api/v2/videos", () => {
    it("cadastra o vídeo, persiste no banco e retorna 201", async () => {
      const response = await inject({
        method: "POST",
        url: "/api/v2/videos",
        payload: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }
      })

      assert.equal(response.statusCode, 201)
      const body = response.json()
      assert.equal(typeof body.id, "string")
      assert.equal(body.video_url, "https://www.youtube.com/watch?v=dQw4w9WgXcQ")
      assert.equal(body.video_id, "dQw4w9WgXcQ")
      assert.ok(!Number.isNaN(Date.parse(body.created_at)))
      assert.ok(!Number.isNaN(Date.parse(body.updated_at)))

      const [row] = await db.select().from(videos).where(eq(videos.id, body.id))
      assert.equal(row?.video_url, body.video_url)
      assert.equal(row?.video_id, "dQw4w9WgXcQ")
    })

    it("enfileira o processamento (transcrição e capítulos) do vídeo cadastrado", async () => {
      const response = await inject({
        method: "POST",
        url: "/api/v2/videos",
        payload: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }
      })

      assert.equal(response.statusCode, 201)
      // Fire and forget: o job pode chegar ao Redis logo depois da resposta
      await waitUntil(async () => (await listWaitingVideoJobs()).length > 0)
      const jobs = await listWaitingVideoJobs()
      assert.equal(jobs.length, 1)
      assert.equal(jobs[0]?.name, "process-video")
      assert.deepEqual(jobs[0]?.data, { videoId: response.json().id })
    })

    it("extrai o video_id do caminho para URLs de outras plataformas", async () => {
      const response = await inject({
        method: "POST",
        url: "/api/v2/videos",
        payload: { url: "https://cdn.example.com/media/aula-01.mp4" }
      })

      assert.equal(response.statusCode, 201)
      assert.equal(response.json().video_id, "aula-01")
    })

    for (const [description, payload] of [
      ["sem o campo url", {}],
      ["com url inválida", { url: "não é uma url" }],
      ["com protocolo diferente de http(s)", { url: "ftp://example.com/video.mp4" }]
    ] as const) {
      it(`retorna 400 VALIDATION_ERROR ${description} e não persiste nada`, async () => {
        const response = await inject({ method: "POST", url: "/api/v2/videos", payload })

        assert.equal(response.statusCode, 400)
        const body = response.json()
        assert.equal(body.error, "VALIDATION_ERROR")
        assert.equal(body.statusCode, 400)
        assert.equal(body.message, "Os dados enviados na requisição são inválidos.")
        assert.equal(body.details[0].field, "url")
        assert.equal(typeof body.details[0].message, "string")
        assert.equal(typeof body.details[0].code, "string")

        assert.equal((await db.select().from(videos)).length, 0)
        assert.equal((await listWaitingVideoJobs()).length, 0)
      })
    }

    it("retorna 400 quando o body não é enviado", async () => {
      const response = await inject({ method: "POST", url: "/api/v2/videos" })

      assert.equal(response.statusCode, 400)
      assert.equal(response.json().error, "VALIDATION_ERROR")
      assert.equal(response.json().details[0].field, "body")
    })

    for (const [description, payload, code] of [
      ["JSON malformado", '{"url": ', "FST_ERR_CTP_INVALID_JSON_BODY"],
      ["body vazio com content-type JSON", "", "FST_ERR_CTP_EMPTY_JSON_BODY"]
    ] as const) {
      it(`retorna 400 no formato padrão de erro para ${description}`, async () => {
        const response = await inject({
          method: "POST",
          url: "/api/v2/videos",
          headers: { "content-type": "application/json" },
          payload
        })

        assert.equal(response.statusCode, 400)
        const body = response.json()
        assert.equal(body.error, code)
        assert.equal(body.statusCode, 400)
        assert.equal(typeof body.message, "string")
      })
    }
  })

  describe("GET /api/v2/videos", () => {
    it("retorna lista vazia quando não há vídeos", async () => {
      const response = await inject({ method: "GET", url: "/api/v2/videos" })

      assert.equal(response.statusCode, 200)
      assert.deepEqual(response.json(), [])
    })

    it("retorna os vídeos ordenados do mais recente para o mais antigo", async () => {
      const oldest = await insertVideo({ video_id: "old", created_at: new Date("2026-01-01T00:00:00Z") })
      const newest = await insertVideo({ video_id: "new", created_at: new Date("2026-03-01T00:00:00Z") })
      const middle = await insertVideo({ video_id: "mid", created_at: new Date("2026-02-01T00:00:00Z") })

      const response = await inject({ method: "GET", url: "/api/v2/videos" })

      assert.equal(response.statusCode, 200)
      assert.deepEqual(
        response.json().map((video: { id: string }) => video.id),
        [newest.id, middle.id, oldest.id]
      )
    })

    it("serializa os vídeos no formato da API", async () => {
      const video = await insertVideo()

      const response = await inject({ method: "GET", url: "/api/v2/videos" })

      assert.deepEqual(response.json(), [
        {
          id: video.id,
          video_url: video.video_url,
          video_id: video.video_id,
          created_at: video.created_at.toISOString(),
          updated_at: video.updated_at.toISOString()
        }
      ])
    })
  })

  describe("GET /api/v2/videos/:id", () => {
    it("retorna 200 com o vídeo encontrado", async () => {
      const video = await insertVideo({ video_url: "https://vimeo.com/123456789", video_id: "123456789" })

      const response = await inject({ method: "GET", url: `/api/v2/videos/${video.id}` })

      assert.equal(response.statusCode, 200)
      assert.deepEqual(response.json(), {
        id: video.id,
        video_url: "https://vimeo.com/123456789",
        video_id: "123456789",
        created_at: video.created_at.toISOString(),
        updated_at: video.updated_at.toISOString()
      })
    })

    it("grava o vídeo no cache com validade de 1 dia", async () => {
      const video = await insertVideo()

      await inject({ method: "GET", url: `/api/v2/videos/${video.id}` })

      const cached = JSON.parse((await redis.get(`video:${video.id}`)) ?? "null")
      assert.equal(cached?.id, video.id)
      const ttl = await redis.ttl(`video:${video.id}`)
      assert.ok(ttl > 0 && ttl <= VIDEO_CACHE_TTL_SECONDS, `TTL inesperado: ${ttl}`)
    })

    it("na segunda leitura responde do cache, sem consultar o banco", async () => {
      const video = await insertVideo()
      await inject({ method: "GET", url: `/api/v2/videos/${video.id}` })
      // Some com o registro do banco: se a resposta ainda vier, veio do cache
      await db.delete(videos).where(eq(videos.id, video.id))

      const response = await inject({ method: "GET", url: `/api/v2/videos/${video.id}` })

      assert.equal(response.statusCode, 200)
      assert.deepEqual(response.json(), {
        id: video.id,
        video_url: video.video_url,
        video_id: video.video_id,
        created_at: video.created_at.toISOString(),
        updated_at: video.updated_at.toISOString()
      })
    })

    it("retorna 404 quando o vídeo não existe", async () => {
      await insertVideo()

      const response = await inject({ method: "GET", url: "/api/v2/videos/inexistente" })

      assert.equal(response.statusCode, 404)
      assert.deepEqual(response.json(), {
        error: "NOT_FOUND",
        message: "Vídeo não encontrado.",
        statusCode: 404
      })
      assert.equal(await redis.exists("video:inexistente"), 0)
    })
  })
})

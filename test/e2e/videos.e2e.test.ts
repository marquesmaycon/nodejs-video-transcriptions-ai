import assert from "node:assert/strict"
import { after, before, beforeEach, describe, it } from "node:test"

import request from "supertest"

import { createTestApp, type TestApp } from "../helpers/app.ts"
import { closeDatabase, resetDatabase } from "../helpers/database.ts"

describe("API de vídeos v2 (e2e)", () => {
  let app: TestApp

  before(async () => {
    app = await createTestApp()
  })

  beforeEach(async () => {
    await resetDatabase()
  })

  after(async () => {
    await app.close()
    await closeDatabase()
  })

  it("cadastra, detalha e lista vídeos em um fluxo completo", async () => {
    const first = await request(app.server)
      .post("/api/v2/videos")
      .send({ url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" })
      .expect("Content-Type", /application\/json/)
      .expect(201)

    const second = await request(app.server)
      .post("/api/v2/videos")
      .send({ url: "https://vimeo.com/123456789" })
      .expect(201)

    assert.equal(first.body.video_id, "dQw4w9WgXcQ")
    assert.equal(second.body.video_id, "123456789")
    assert.notEqual(first.body.id, second.body.id)

    const detail = await request(app.server)
      .get(`/api/v2/videos/${first.body.id}`)
      .expect("Content-Type", /application\/json/)
      .expect(200)

    assert.deepEqual(detail.body, first.body)

    const list = await request(app.server)
      .get("/api/v2/videos")
      .expect("Content-Type", /application\/json/)
      .expect(200)

    // Mais recente primeiro
    assert.deepEqual(list.body, [second.body, first.body])
  })

  it("GET /api/v2/videos retorna lista vazia sem vídeos cadastrados", async () => {
    const response = await request(app.server).get("/api/v2/videos").expect(200)

    assert.deepEqual(response.body, [])
  })

  it("GET /api/v2/videos/:id retorna 404 para um id inexistente", async () => {
    const response = await request(app.server).get("/api/v2/videos/inexistente").expect(404)

    assert.deepEqual(response.body, {
      error: "NOT_FOUND",
      message: "Vídeo não encontrado.",
      statusCode: 404
    })
  })

  it("POST /api/v2/videos retorna 400 com detalhes para uma URL inválida", async () => {
    const response = await request(app.server)
      .post("/api/v2/videos")
      .send({ url: "ftp://example.com/video.mp4" })
      .expect("Content-Type", /application\/json/)
      .expect(400)

    assert.deepEqual(response.body, {
      error: "VALIDATION_ERROR",
      message: "Os dados enviados na requisição são inválidos.",
      statusCode: 400,
      details: [{ field: "url", message: 'O campo "url" deve ser uma URL http(s) válida.', code: "invalid_format" }]
    })

    await request(app.server).get("/api/v2/videos").expect(200, [])
  })

  it("POST /api/v2/videos retorna 400 para um JSON malformado", async () => {
    const response = await request(app.server)
      .post("/api/v2/videos")
      .set("Content-Type", "application/json")
      .send('{"url": ')
      .expect(400)

    assert.equal(response.body.statusCode, 400)
    assert.equal(response.body.error, "FST_ERR_CTP_INVALID_JSON_BODY")
  })

  it("retorna 404 para rotas inexistentes", async () => {
    await request(app.server).get("/api/v2/nao-existe").expect(404)
  })
})

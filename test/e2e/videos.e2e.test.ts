import assert from "node:assert/strict"
import { after, before, beforeEach, describe, it } from "node:test"

import { createTestApp, type TestApp } from "../helpers/app.ts"
import { type AuthenticatedInject, authenticatedInject } from "../helpers/auth.ts"
import { closeDatabase, resetDatabase } from "../helpers/database.ts"

describe("API de vídeos (e2e)", () => {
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
    await closeDatabase()
  })

  it("cadastra, detalha e lista vídeos em um fluxo completo", async () => {
    const first = await inject({
      method: "POST",
      url: "/api/v2/videos",
      payload: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" }
    })

    assert.equal(first.statusCode, 201)
    assert.match(String(first.headers["content-type"]), /application\/json/)

    const second = await inject({
      method: "POST",
      url: "/api/v2/videos",
      payload: { url: "https://vimeo.com/123456789" }
    })

    assert.equal(second.statusCode, 201)

    const firstBody = first.json()
    const secondBody = second.json()

    assert.equal(firstBody.video_id, "dQw4w9WgXcQ")
    assert.equal(secondBody.video_id, "123456789")
    assert.notEqual(firstBody.id, secondBody.id)

    const detail = await inject({ method: "GET", url: `/api/v2/videos/${firstBody.id}` })

    assert.equal(detail.statusCode, 200)
    assert.match(String(detail.headers["content-type"]), /application\/json/)
    assert.deepEqual(detail.json(), firstBody)

    const list = await inject({ method: "GET", url: "/api/v2/videos" })

    assert.equal(list.statusCode, 200)
    assert.match(String(list.headers["content-type"]), /application\/json/)
    // Mais recente primeiro
    assert.deepEqual(list.json(), [secondBody, firstBody])
  })

  it("GET /api/v2/videos retorna lista vazia sem vídeos cadastrados", async () => {
    const response = await inject({ method: "GET", url: "/api/v2/videos" })

    assert.equal(response.statusCode, 200)
    assert.deepEqual(response.json(), [])
  })

  it("GET /api/v2/videos/:id retorna 404 para um id inexistente", async () => {
    const response = await inject({ method: "GET", url: "/api/v2/videos/inexistente" })

    assert.equal(response.statusCode, 404)
    assert.deepEqual(response.json(), {
      error: "NOT_FOUND",
      message: "Vídeo não encontrado.",
      statusCode: 404
    })
  })

  it("POST /api/v2/videos retorna 400 com detalhes para uma URL inválida", async () => {
    const response = await inject({
      method: "POST",
      url: "/api/v2/videos",
      payload: { url: "ftp://example.com/video.mp4" }
    })

    assert.equal(response.statusCode, 400)
    assert.match(String(response.headers["content-type"]), /application\/json/)
    assert.deepEqual(response.json(), {
      error: "VALIDATION_ERROR",
      message: "Os dados enviados na requisição são inválidos.",
      statusCode: 400,
      details: [{ field: "url", message: 'O campo "url" deve ser uma URL http(s) válida.', code: "invalid_format" }]
    })

    const list = await inject({ method: "GET", url: "/api/v2/videos" })

    assert.equal(list.statusCode, 200)
    assert.deepEqual(list.json(), [])
  })

  it("POST /api/v2/videos retorna 400 para um JSON malformado", async () => {
    const response = await inject({
      method: "POST",
      url: "/api/v2/videos",
      headers: { "content-type": "application/json" },
      payload: '{"url": '
    })

    assert.equal(response.statusCode, 400)
    const body = response.json()
    assert.equal(body.statusCode, 400)
    assert.equal(body.error, "FST_ERR_CTP_INVALID_JSON_BODY")
  })

  it("retorna 404 para rotas inexistentes", async () => {
    const response = await inject({ method: "GET", url: "/api/v2/nao-existe" })

    assert.equal(response.statusCode, 404)
  })
})

import assert from "node:assert/strict"
import { after, before, beforeEach, describe, it } from "node:test"

import { createTestApp, type TestApp } from "../../../helpers/app.ts"
import { type AuthenticatedInject, authenticatedInject } from "../../../helpers/auth.ts"
import {
  closeDatabase,
  insertChapter,
  insertTranscription,
  insertVideo,
  resetDatabase
} from "../../../helpers/database.ts"
import { videoChapters } from "#/modules/chapters/infrastructure/storage/tables.ts"
import { videoTranscriptions } from "#/modules/transcriptions/infrastructure/storage/tables.ts"
import { videos } from "#/modules/videos/infrastructure/storage/tables.ts"
import { db } from "#/shared/database/client.ts"

const forbidden = { error: "FORBIDDEN", message: "Seu papel não permite esta operação.", statusCode: 403 }

describe("autorização (RBAC) das rotas privadas (integração)", () => {
  let app: TestApp
  let videoId: string

  before(async () => {
    app = await createTestApp()
  })

  beforeEach(async () => {
    await resetDatabase()
    const video = await insertVideo()
    videoId = video.id
    await insertTranscription({ video_id: videoId })
    await insertChapter({ video_id: videoId })
  })

  after(async () => {
    await app.close()
    await closeDatabase()
  })

  const readRoutes = () =>
    [
      { method: "GET", url: "/api/v2/videos" },
      { method: "GET", url: `/api/v2/videos/${videoId}` },
      { method: "GET", url: `/api/v2/videos/${videoId}/transcriptions` },
      { method: "GET", url: `/api/v2/videos/${videoId}/chapters` }
    ] as const

  const writeRoutes = () =>
    [
      { method: "POST", url: "/api/v2/videos", payload: { url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" } },
      { method: "POST", url: `/api/v2/videos/${videoId}/transcriptions` },
      { method: "DELETE", url: `/api/v2/videos/${videoId}/transcriptions` },
      { method: "POST", url: `/api/v2/videos/${videoId}/chapters` },
      { method: "DELETE", url: `/api/v2/videos/${videoId}/chapters` }
    ] as const

  describe("papel USER", () => {
    let inject: AuthenticatedInject

    beforeEach(async () => {
      inject = await authenticatedInject(app, { role: "USER" })
    })

    it("consulta todas as rotas de leitura", async () => {
      for (const route of readRoutes()) {
        const response = await inject(route)
        assert.equal(response.statusCode, 200, `${route.method} ${route.url}`)
      }
    })

    it("recebe 403 em todas as rotas de escrita, sem alterar o banco", async () => {
      for (const route of writeRoutes()) {
        const response = await inject(route)
        assert.equal(response.statusCode, 403, `${route.method} ${route.url}`)
        assert.deepEqual(response.json(), forbidden)
      }

      assert.equal((await db.select().from(videos)).length, 1)
      assert.equal((await db.select().from(videoTranscriptions)).length, 1)
      assert.equal((await db.select().from(videoChapters)).length, 1)
    })

    it("recebe 403 antes da validação do body", async () => {
      const response = await inject({ method: "POST", url: "/api/v2/videos", payload: {} })

      assert.equal(response.statusCode, 403)
      assert.deepEqual(response.json(), forbidden)
    })
  })

  describe("papel ADMIN", () => {
    let inject: AuthenticatedInject

    beforeEach(async () => {
      inject = await authenticatedInject(app, { role: "ADMIN" })
    })

    it("consulta todas as rotas de leitura", async () => {
      for (const route of readRoutes()) {
        const response = await inject(route)
        assert.equal(response.statusCode, 200, `${route.method} ${route.url}`)
      }
    })

    it("passa pela autorização nas rotas de escrita", async () => {
      const created = await inject(writeRoutes()[0])
      assert.equal(created.statusCode, 201)

      const deleted = await inject({ method: "DELETE", url: `/api/v2/videos/${videoId}/chapters` })
      assert.equal(deleted.statusCode, 204)
    })
  })

  it("documenta o 403 só nas rotas de escrita", () => {
    const document = app.swagger() as unknown as {
      paths: Record<string, Record<string, { responses: Record<string, unknown> }>>
    }

    for (const [path, operations] of Object.entries(document.paths)) {
      if (!path.startsWith("/api/v2/videos")) continue
      for (const [method, operation] of Object.entries(operations)) {
        assert.equal("403" in operation.responses, method !== "get", `${method.toUpperCase()} ${path}`)
      }
    }
  })
})

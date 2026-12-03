import assert from "node:assert/strict"
import { after, before, beforeEach, describe, it } from "node:test"

import jwt from "jsonwebtoken"

import { createTestApp, type TestApp } from "../../../helpers/app.ts"
import { bearer, createAuthenticatedUser, startSession } from "../../../helpers/auth.ts"
import { closeDatabase, resetDatabase } from "../../../helpers/database.ts"
import { env } from "#/env.ts"
import { generateJwt } from "#/modules/user/infrastructure/auth/token-generator.jwt.ts"
import { sessions } from "#/modules/user/infrastructure/storage/tables.ts"
import { db } from "#/shared/database/client.ts"

const unauthorized = { error: "UNAUTHORIZED", message: "Acesso não autorizado.", statusCode: 401 }

/** Rotas privadas de cada módulo: todas passam pelo `AuthenticateHook` antes da validação e do handler. */
const privateRoutes = [
  { method: "GET", url: "/api/v2/videos" },
  { method: "POST", url: "/api/v2/videos" },
  { method: "GET", url: "/api/v2/videos/qualquer/transcriptions" },
  { method: "GET", url: "/api/v2/videos/qualquer/chapters" }
] as const

describe("autenticação das rotas privadas (integração)", () => {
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

  for (const route of privateRoutes) {
    it(`${route.method} ${route.url} retorna 401 sem token`, async () => {
      const response = await app.inject(route)

      assert.equal(response.statusCode, 401)
      assert.equal(response.headers["www-authenticate"], "Bearer")
      assert.deepEqual(response.json(), unauthorized)
    })
  }

  it("aceita o token emitido pelo sign-in", async () => {
    await app.inject({
      method: "POST",
      url: "/api/v2/auth/sign-up",
      payload: {
        firstName: "Maria",
        lastName: "Silva",
        email: "maria.silva@example.com",
        password: "s3nh4-f0rt3",
        confirmPassword: "s3nh4-f0rt3"
      }
    })
    const signIn = await app.inject({
      method: "POST",
      url: "/api/v2/auth/sign-in",
      payload: { email: "maria.silva@example.com", password: "s3nh4-f0rt3" }
    })

    const response = await app.inject({
      method: "GET",
      url: "/api/v2/videos",
      headers: bearer(signIn.json().access_token)
    })

    assert.equal(response.statusCode, 200)
  })

  for (const [description, makeToken] of [
    ["malformado", async () => "nao-e-um-jwt"],
    [
      "assinado com outro segredo",
      async () => {
        const { user } = await createAuthenticatedUser()
        return jwt.sign({}, "outro-segredo-com-pelo-menos-32-chars", { subject: user.id })
      }
    ],
    [
      "expirado",
      async () => {
        const { user } = await createAuthenticatedUser()
        return jwt.sign({ exp: Math.floor(Date.now() / 1000) - 60 }, env.JWT_SECRET, { subject: user.id })
      }
    ],
    ["de um usuário que não existe", async () => generateJwt({ userId: "usr_inexistente", jti: "jti_qualquer" })],
    [
      "sem sessão ativa",
      async () => {
        const { user } = await createAuthenticatedUser()
        await db.delete(sessions)
        return generateJwt({ userId: user.id, jti: "jti_qualquer" })
      }
    ],
    [
      "com o jti de uma sessão anterior",
      async () => {
        const { user, accessToken } = await createAuthenticatedUser()
        await startSession(user.id)
        return accessToken
      }
    ],
    [
      "sem o claim jti",
      async () => {
        const { user } = await createAuthenticatedUser()
        return jwt.sign({}, env.JWT_SECRET, { subject: user.id })
      }
    ],
    ["de um usuário inativo", async () => (await createAuthenticatedUser({ active: false })).accessToken]
  ] as const) {
    it(`retorna 401 para um token ${description}`, async () => {
      const response = await app.inject({
        method: "GET",
        url: "/api/v2/videos",
        headers: bearer(await makeToken())
      })

      assert.equal(response.statusCode, 401)
      assert.deepEqual(response.json(), unauthorized)
    })
  }

  it("autentica antes de validar a requisição", async () => {
    const response = await app.inject({ method: "POST", url: "/api/v2/videos", payload: { url: "inválida" } })

    assert.equal(response.statusCode, 401)
  })

  it("mantém públicas as rotas de autenticação", async () => {
    const response = await app.inject({ method: "POST", url: "/api/v2/auth/sign-in", payload: {} })

    assert.equal(response.statusCode, 400)
  })

  it("documenta o Bearer apenas nas rotas privadas do OpenAPI", () => {
    const document = app.swagger() as {
      components: { securitySchemes: Record<string, unknown> }
      paths: Record<string, Record<string, { security?: unknown }>>
    }

    assert.deepEqual(document.components.securitySchemes.bearerAuth, {
      type: "http",
      scheme: "bearer",
      bearerFormat: "JWT",
      description: "Token de acesso obtido em `POST /api/v2/auth/sign-in`."
    })
    assert.deepEqual(document.paths["/api/v2/videos"]?.get?.security, [{ bearerAuth: [] }])
    assert.deepEqual(document.paths["/api/v2/videos/{id}/chapters"]?.post?.security, [{ bearerAuth: [] }])
    assert.equal(document.paths["/api/v2/auth/sign-in"]?.post?.security, undefined)
    assert.equal(document.paths["/api/v2/auth/sign-up"]?.post?.security, undefined)
    assert.equal(document.paths["/api/v2/auth/refresh"]?.post?.security, undefined)
    assert.equal(document.paths["/api/v2/auth/sign-out"]?.post?.security, undefined)
  })
})

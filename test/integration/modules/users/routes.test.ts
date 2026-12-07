import assert from "node:assert/strict"
import { after, before, beforeEach, describe, it } from "node:test"

import bcrypt from "bcrypt"
import { eq } from "drizzle-orm"
import jwt, { type JwtPayload } from "jsonwebtoken"

import { createTestApp, type TestApp } from "../../../helpers/app.ts"
import { bearer } from "../../../helpers/auth.ts"
import { listSessions, setSessionExpiresAt } from "../../../helpers/cache.ts"
import { closeDatabase, insertUser, resetDatabase } from "../../../helpers/database.ts"
import { env } from "#/env.ts"
import { Session } from "#/modules/users/domain/session.ts"
import { users } from "#/modules/users/infrastructure/storage/tables.ts"
import { db } from "#/shared/database/client.ts"

const invalidRefreshToken = {
  error: "UNAUTHORIZED",
  message: "Refresh token inválido ou expirado.",
  statusCode: 401
}

const signUpPayload = {
  firstName: "Maria",
  lastName: "Silva",
  email: "maria.silva@example.com",
  password: "s3nh4-f0rt3",
  confirmPassword: "s3nh4-f0rt3"
}

describe("rotas de autenticação (integração)", () => {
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

  /** Sign-in com a senha padrão de `insertUser`. */
  const signIn = (email = "maria.silva@example.com") =>
    app.inject({ method: "POST", url: "/api/v2/auth/sign-in", payload: { email, password: "s3nh4-f0rt3" } })

  /** Status de uma rota privada chamada com o token de acesso. */
  const getVideosStatus = async (accessToken: string) =>
    (await app.inject({ method: "GET", url: "/api/v2/videos", headers: bearer(accessToken) })).statusCode

  const refresh = (refreshToken: string) =>
    app.inject({ method: "POST", url: "/api/v2/auth/refresh", payload: { refresh_token: refreshToken } })

  const signOut = (refreshToken: string) =>
    app.inject({ method: "POST", url: "/api/v2/auth/sign-out", payload: { refresh_token: refreshToken } })

  describe("POST /api/v2/auth/sign-up", () => {
    it("cadastra a conta com o hash da senha e retorna 201", async () => {
      const response = await app.inject({ method: "POST", url: "/api/v2/auth/sign-up", payload: signUpPayload })

      assert.equal(response.statusCode, 201)
      assert.deepEqual(response.json(), { message: "Usuário cadastrado com sucesso." })

      const [row] = await db.select().from(users).where(eq(users.email, signUpPayload.email))
      assert.equal(row?.first_name, "Maria")
      assert.equal(row?.last_name, "Silva")
      assert.equal(row?.active, true)
      assert.equal(row?.role, "USER")
      assert.notEqual(row?.password, signUpPayload.password)
      assert.ok(await bcrypt.compare(signUpPayload.password, row?.password ?? ""))
    })

    it("retorna 400 VALIDATION_ERROR se as senhas não coincidem e não persiste nada", async () => {
      const response = await app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-up",
        payload: { ...signUpPayload, confirmPassword: "outra-senha" }
      })

      assert.equal(response.statusCode, 400)
      const body = response.json()
      assert.equal(body.error, "VALIDATION_ERROR")
      assert.ok(body.details.some((detail: { field: string }) => detail.field === "confirmPassword"))
      assert.equal((await db.select().from(users)).length, 0)
    })

    it("retorna 400 VALIDATION_ERROR sem campos obrigatórios", async () => {
      const response = await app.inject({ method: "POST", url: "/api/v2/auth/sign-up", payload: {} })

      assert.equal(response.statusCode, 400)
      assert.equal(response.json().error, "VALIDATION_ERROR")
    })

    it("retorna 409 CONFLICT se o e-mail já está cadastrado", async () => {
      await insertUser({ email: signUpPayload.email })

      const response = await app.inject({ method: "POST", url: "/api/v2/auth/sign-up", payload: signUpPayload })

      assert.equal(response.statusCode, 409)
      assert.deepEqual(response.json(), {
        error: "CONFLICT",
        message: "Este e-mail já está cadastrado.",
        statusCode: 409
      })
      assert.equal((await db.select().from(users)).length, 1)
    })
  })

  describe("POST /api/v2/auth/sign-in", () => {
    it("retorna 200 com um JWT assinado contendo o id do usuário e um refresh token", async () => {
      const user = await insertUser({ email: "maria.silva@example.com", password: "s3nh4-f0rt3" })

      const response = await app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-in",
        payload: { email: "maria.silva@example.com", password: "s3nh4-f0rt3" }
      })

      assert.equal(response.statusCode, 200)
      const body = response.json()
      assert.deepEqual(Object.keys(body), ["access_token", "refresh_token"])

      const payload = jwt.verify(body.access_token, env.JWT_SECRET) as JwtPayload
      assert.equal(payload.sub, user?.id)
      assert.ok(payload.exp && payload.iat && payload.exp > payload.iat)
    })

    it("abre a sessão do usuário com o jti do token de acesso e só o hash do refresh token", async () => {
      const user = await insertUser()

      const { access_token, refresh_token } = (await signIn()).json()

      const rows = await listSessions()
      assert.equal(rows.length, 1)
      assert.equal(rows[0]?.userId, user?.id)
      assert.equal(rows[0]?.jti, jwt.decode(access_token, { json: true })?.jti)
      assert.equal(rows[0]?.refreshTokenHash, Session.hashRefreshToken(refresh_token))
      assert.ok((rows[0]?.expiresAt.getTime() ?? 0) > Date.now())
    })

    it("autentica uma conta criada pelo sign-up", async () => {
      await app.inject({ method: "POST", url: "/api/v2/auth/sign-up", payload: signUpPayload })

      const response = await app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-in",
        payload: { email: signUpPayload.email, password: signUpPayload.password }
      })

      const [row] = await db.select().from(users).where(eq(users.email, signUpPayload.email))
      assert.equal(response.statusCode, 200)
      assert.equal(jwt.decode(response.json().access_token)?.sub, row?.id)
    })

    for (const [description, payload] of [
      ["com senha errada", { email: "maria.silva@example.com", password: "senha-errada" }],
      ["com e-mail inexistente", { email: "ninguem@example.com", password: "s3nh4-f0rt3" }]
    ] as const) {
      it(`retorna 403 FORBIDDEN ${description}`, async () => {
        await insertUser({ email: "maria.silva@example.com", password: "s3nh4-f0rt3" })

        const response = await app.inject({ method: "POST", url: "/api/v2/auth/sign-in", payload })

        assert.equal(response.statusCode, 403)
        assert.deepEqual(response.json(), {
          error: "FORBIDDEN",
          message: "E-mail ou senha inválidos.",
          statusCode: 403
        })
      })
    }

    it("retorna 400 VALIDATION_ERROR sem campos obrigatórios", async () => {
      const response = await app.inject({ method: "POST", url: "/api/v2/auth/sign-in", payload: {} })

      assert.equal(response.statusCode, 400)
      assert.equal(response.json().error, "VALIDATION_ERROR")
    })
  })

  describe("POST /api/v2/auth/refresh", () => {
    it("troca o refresh token por um novo par que dá acesso às rotas privadas", async () => {
      const user = await insertUser()
      const { refresh_token } = (await signIn()).json()

      const response = await refresh(refresh_token)

      assert.equal(response.statusCode, 200)
      const body = response.json()
      assert.deepEqual(Object.keys(body), ["access_token", "refresh_token"])
      assert.notEqual(body.refresh_token, refresh_token)
      assert.equal(jwt.decode(body.access_token)?.sub, user?.id)
      assert.equal(await getVideosStatus(body.access_token), 200)
    })

    it("rotaciona: o refresh token e o token de acesso anteriores deixam de valer na hora", async () => {
      await insertUser()
      const { access_token, refresh_token } = (await signIn()).json()

      await refresh(refresh_token)

      assert.equal(await getVideosStatus(access_token), 401)
      const response = await refresh(refresh_token)
      assert.equal(response.statusCode, 401)
      assert.deepEqual(response.json(), invalidRefreshToken)
    })

    it("mantém uma única linha por usuário, com o jti do token de acesso atual", async () => {
      const user = await insertUser()
      const first = (await signIn()).json()
      const { access_token, refresh_token } = (await refresh(first.refresh_token)).json()

      const rows = await listSessions()
      assert.equal(rows.length, 1)
      assert.equal(rows[0]?.userId, user?.id)
      assert.equal(rows[0]?.jti, jwt.decode(access_token, { json: true })?.jti)
      assert.equal(rows[0]?.refreshTokenHash, Session.hashRefreshToken(refresh_token))
    })

    it("aceita só uma de duas renovações concorrentes com o mesmo token", async () => {
      await insertUser()
      const { refresh_token } = (await signIn()).json()

      const responses = await Promise.all([refresh(refresh_token), refresh(refresh_token)])

      assert.deepEqual(responses.map((response) => response.statusCode).sort(), [200, 401])
      const winner = responses.find((response) => response.statusCode === 200)?.json()
      assert.equal(await getVideosStatus(winner.access_token), 200)
    })

    it("retorna 401 para uma sessão expirada", async () => {
      const user = await insertUser()
      const { refresh_token } = (await signIn()).json()
      await setSessionExpiresAt(user.id, new Date(Date.now() - 1000))

      const response = await refresh(refresh_token)

      assert.equal(response.statusCode, 401)
      assert.deepEqual(response.json(), invalidRefreshToken)
    })

    it("retorna 401 se a conta foi desativada depois do sign-in", async () => {
      await insertUser()
      const { refresh_token } = (await signIn()).json()
      await db.update(users).set({ active: false })

      const response = await refresh(refresh_token)

      assert.equal(response.statusCode, 401)
    })

    it("retorna 401 para um refresh token desconhecido", async () => {
      const response = await refresh("token-que-nao-existe")

      assert.equal(response.statusCode, 401)
      assert.deepEqual(response.json(), invalidRefreshToken)
    })

    it("retorna 400 VALIDATION_ERROR sem o refresh token", async () => {
      const response = await app.inject({ method: "POST", url: "/api/v2/auth/refresh", payload: {} })

      assert.equal(response.statusCode, 400)
      assert.equal(response.json().error, "VALIDATION_ERROR")
    })
  })

  describe("sessão única por usuário", () => {
    it("um novo sign-in invalida o token de acesso e o refresh token da sessão anterior", async () => {
      await insertUser()
      const previous = (await signIn()).json()
      const current = (await signIn()).json()

      assert.equal(await getVideosStatus(previous.access_token), 401)
      assert.equal((await refresh(previous.refresh_token)).statusCode, 401)
      assert.equal(await getVideosStatus(current.access_token), 200)
      assert.equal((await listSessions()).length, 1)
    })

    it("não afeta a sessão de outros usuários", async () => {
      await insertUser({ email: "maria.silva@example.com" })
      await insertUser({ email: "joao@example.com" })
      const maria = (await signIn()).json()

      await signIn("joao@example.com")

      assert.equal(await getVideosStatus(maria.access_token), 200)
    })
  })

  describe("POST /api/v2/auth/sign-out", () => {
    it("encerra a sessão: refresh token e token de acesso deixam de valer", async () => {
      await insertUser()
      const { access_token, refresh_token } = (await signIn()).json()

      const response = await signOut(refresh_token)

      assert.equal(response.statusCode, 204)
      assert.equal(response.body, "")
      assert.equal(await getVideosStatus(access_token), 401)
      assert.equal((await refresh(refresh_token)).statusCode, 401)
      assert.equal((await listSessions()).length, 0)
    })

    it("é idempotente: retorna 204 para token desconhecido ou de sessão já encerrada", async () => {
      await insertUser()
      const { refresh_token } = (await signIn()).json()
      await signOut(refresh_token)

      assert.equal((await signOut(refresh_token)).statusCode, 204)
      assert.equal((await signOut("token-que-nao-existe")).statusCode, 204)
    })

    it("com um refresh token já rotacionado, não encerra a sessão atual", async () => {
      await insertUser()
      const first = (await signIn()).json()
      const current = (await refresh(first.refresh_token)).json()

      await signOut(first.refresh_token)

      assert.equal(await getVideosStatus(current.access_token), 200)
    })

    it("retorna 400 VALIDATION_ERROR sem o refresh token", async () => {
      const response = await app.inject({ method: "POST", url: "/api/v2/auth/sign-out", payload: {} })

      assert.equal(response.statusCode, 400)
      assert.equal(response.json().error, "VALIDATION_ERROR")
    })
  })

  // Sem FK entre o Redis e o Postgres, a sessão de um usuário removido fica até expirar, mas não vale mais nada
  it("nega o acesso e a renovação depois que o usuário é removido", async () => {
    await insertUser()
    const { access_token, refresh_token } = (await signIn()).json()

    await db.delete(users)

    assert.equal(await getVideosStatus(access_token), 401)
    assert.equal((await refresh(refresh_token)).statusCode, 401)
  })
})

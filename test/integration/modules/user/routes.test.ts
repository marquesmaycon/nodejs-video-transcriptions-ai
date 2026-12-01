import assert from "node:assert/strict"
import { after, before, beforeEach, describe, it } from "node:test"

import bcrypt from "bcrypt"
import { eq } from "drizzle-orm"

import { createTestApp, type TestApp } from "../../../helpers/app.ts"
import { closeDatabase, insertUser, resetDatabase } from "../../../helpers/database.ts"
import { users } from "#/modules/user/infrastructure/storage/tables.ts"
import { db } from "#/shared/database/client.ts"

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

  describe("POST /api/v2/auth/sign-up", () => {
    it("cadastra a conta com o hash da senha e retorna 201", async () => {
      const response = await app.inject({ method: "POST", url: "/api/v2/auth/sign-up", payload: signUpPayload })

      assert.equal(response.statusCode, 201)
      assert.deepEqual(response.json(), { message: "Usuário cadastrado com sucesso." })

      const [row] = await db.select().from(users).where(eq(users.email, signUpPayload.email))
      assert.equal(row?.first_name, "Maria")
      assert.equal(row?.last_name, "Silva")
      assert.equal(row?.active, true)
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
    it("retorna 200 com o usuário autenticado, sem a senha", async () => {
      const user = await insertUser({ email: "maria.silva@example.com", password: "s3nh4-f0rt3" })

      const response = await app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-in",
        payload: { email: "maria.silva@example.com", password: "s3nh4-f0rt3" }
      })

      assert.equal(response.statusCode, 200)
      assert.deepEqual(response.json(), {
        id: user?.id,
        first_name: "Maria",
        last_name: "Silva",
        email: "maria.silva@example.com",
        active: true,
        created_at: user?.created_at.toISOString(),
        updated_at: user?.updated_at.toISOString()
      })
    })

    it("autentica uma conta criada pelo sign-up", async () => {
      await app.inject({ method: "POST", url: "/api/v2/auth/sign-up", payload: signUpPayload })

      const response = await app.inject({
        method: "POST",
        url: "/api/v2/auth/sign-in",
        payload: { email: signUpPayload.email, password: signUpPayload.password }
      })

      assert.equal(response.statusCode, 200)
      assert.equal(response.json().email, signUpPayload.email)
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
})

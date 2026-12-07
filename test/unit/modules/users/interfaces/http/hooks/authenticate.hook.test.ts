import assert from "node:assert/strict"
import { describe, it, mock } from "node:test"

import type { FastifyReply, FastifyRequest } from "fastify"

import type { AuthenticateUseCase } from "#/modules/users/application/authenticate.use-case.ts"
import { AuthenticateDTO } from "#/modules/users/application/dto/authenticate.dto.ts"
import { ReturnUserDTO } from "#/modules/users/application/dto/return-user.dto.ts"
import { InvalidAccessTokenError } from "#/modules/users/application/exceptions.ts"
import { AuthenticateHook } from "#/modules/users/interfaces/http/hooks/authenticate.hook.ts"

const user = new ReturnUserDTO({
  id: "usr_1",
  firstName: "Maria",
  lastName: "Silva",
  email: "maria@example.com",
  active: true,
  role: "USER",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z")
})

function makeHook(execute: (input: AuthenticateDTO) => Promise<ReturnUserDTO>) {
  const useCase = { execute: mock.fn(execute) }
  return { hook: new AuthenticateHook(useCase as unknown as AuthenticateUseCase), execute: useCase.execute }
}

function makeRequest(authorization?: string) {
  return { headers: authorization === undefined ? {} : { authorization } } as FastifyRequest
}

function makeReply() {
  const reply = {
    code: mock.fn(() => reply),
    header: mock.fn(() => reply),
    send: mock.fn(() => reply)
  }
  return reply
}

function assertUnauthorized(reply: ReturnType<typeof makeReply>) {
  assert.deepEqual(reply.code.mock.calls[0]?.arguments, [401])
  assert.deepEqual(reply.header.mock.calls[0]?.arguments, ["WWW-Authenticate", "Bearer"])
  assert.deepEqual(reply.send.mock.calls[0]?.arguments, [
    { error: "UNAUTHORIZED", message: "Acesso não autorizado.", statusCode: 401 }
  ])
}

describe("AuthenticateHook", () => {
  it("valida o token do header Bearer e injeta o usuário na requisição", async () => {
    const { hook, execute } = makeHook(async () => user)
    const request = makeRequest("Bearer abc.def.ghi")
    const reply = makeReply()

    await hook.handle(request, reply as unknown as FastifyReply)

    assert.equal(request.user, user)
    assert.deepEqual(execute.mock.calls[0]?.arguments, [new AuthenticateDTO({ accessToken: "abc.def.ghi" })])
    assert.equal(reply.code.mock.callCount(), 0)
    assert.equal(reply.send.mock.callCount(), 0)
  })

  it("aceita o esquema Bearer em qualquer caixa", async () => {
    const { hook } = makeHook(async () => user)
    const request = makeRequest("bearer abc")

    await hook.handle(request, makeReply() as unknown as FastifyReply)

    assert.equal(request.user, user)
  })

  for (const [description, authorization] of [
    ["sem o header Authorization", undefined],
    ["com header vazio", ""],
    ["com outro esquema", "Basic dXNlcjpzZW5oYQ=="],
    ["com Bearer sem token", "Bearer"],
    ["com partes a mais", "Bearer abc def"]
  ] as const) {
    it(`responde 401 ${description}, sem chamar o use case`, async () => {
      const { hook, execute } = makeHook(async () => user)
      const request = makeRequest(authorization)
      const reply = makeReply()

      await hook.handle(request, reply as unknown as FastifyReply)

      assertUnauthorized(reply)
      assert.equal(execute.mock.callCount(), 0)
      assert.equal(request.user, undefined)
    })
  }

  it("responde 401 quando o use case rejeita o token", async () => {
    const { hook } = makeHook(async () => {
      throw new InvalidAccessTokenError()
    })
    const request = makeRequest("Bearer expirado")
    const reply = makeReply()

    await hook.handle(request, reply as unknown as FastifyReply)

    assertUnauthorized(reply)
    assert.equal(request.user, undefined)
  })

  it("propaga erros inesperados para o error handler", async () => {
    const failure = new Error("banco fora do ar")
    const { hook } = makeHook(async () => {
      throw failure
    })

    await assert.rejects(hook.handle(makeRequest("Bearer abc"), makeReply() as unknown as FastifyReply), failure)
  })
})

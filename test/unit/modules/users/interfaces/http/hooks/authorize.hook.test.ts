import assert from "node:assert/strict"
import { describe, it, mock } from "node:test"

import type { FastifyReply, FastifyRequest } from "fastify"

import type { UserRole } from "#/modules/users/domain/role.ts"
import { authorizeHook, requiredPermission } from "#/modules/users/interfaces/http/hooks/authorize.hook.ts"

function makeRequest(method: string, role: UserRole) {
  return { method, user: { role } } as FastifyRequest
}

function makeReply() {
  const reply = {
    code: mock.fn(() => reply),
    send: mock.fn(() => reply)
  }
  return reply
}

describe("requiredPermission", () => {
  for (const method of ["GET", "HEAD", "OPTIONS", "get"]) {
    it(`${method} exige read`, () => {
      assert.equal(requiredPermission(method), "read")
    })
  }

  // Qualquer método fora da lista de leitura exige escrita, inclusive os que a API ainda não usa
  for (const method of ["POST", "PUT", "PATCH", "DELETE", "PROPFIND"]) {
    it(`${method} exige write`, () => {
      assert.equal(requiredPermission(method), "write")
    })
  }
})

describe("authorizeHook", () => {
  for (const [role, method] of [
    ["USER", "GET"],
    ["ADMIN", "GET"],
    ["ADMIN", "POST"],
    ["ADMIN", "PUT"],
    ["ADMIN", "PATCH"],
    ["ADMIN", "DELETE"]
  ] as const) {
    it(`deixa ${role} seguir em ${method}`, async () => {
      const reply = makeReply()

      await authorizeHook(makeRequest(method, role), reply as unknown as FastifyReply)

      assert.equal(reply.code.mock.callCount(), 0)
      assert.equal(reply.send.mock.callCount(), 0)
    })
  }

  for (const method of ["POST", "PUT", "PATCH", "DELETE"]) {
    it(`responde 403 a USER em ${method}`, async () => {
      const reply = makeReply()

      await authorizeHook(makeRequest(method, "USER"), reply as unknown as FastifyReply)

      assert.deepEqual(reply.code.mock.calls[0]?.arguments, [403])
      assert.deepEqual(reply.send.mock.calls[0]?.arguments, [
        { error: "FORBIDDEN", message: "Seu papel não permite esta operação.", statusCode: 403 }
      ])
    })
  }
})

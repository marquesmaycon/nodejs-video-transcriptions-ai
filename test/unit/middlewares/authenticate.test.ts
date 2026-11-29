import assert from "node:assert/strict"
import { describe, it, mock } from "node:test"

import type { FastifyReply, FastifyRequest } from "fastify"

import { authenticate } from "../../../src/middlewares/authenticate.ts"

describe("authenticate", () => {
  it("injeta o usuário resolvido na requisição", async () => {
    const request = {} as FastifyRequest
    const reply = { code: mock.fn(), send: mock.fn() }

    await authenticate(request, reply as unknown as FastifyReply)

    assert.equal(typeof request.user.id, "string")
    assert.equal(typeof request.user.email, "string")
    assert.equal(reply.code.mock.callCount(), 0)
    assert.equal(reply.send.mock.callCount(), 0)
  })
})

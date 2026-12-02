import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { RefreshToken } from "#/modules/user/domain/refresh-token.ts"

const DAY_IN_MS = 24 * 60 * 60 * 1000

describe("RefreshToken", () => {
  describe("issue", () => {
    it("emite um token ativo do usuário, válido pelo número de dias informado", () => {
      const before = Date.now()
      const { refreshToken } = RefreshToken.issue({ userId: "usr_1", expiresInDays: 7 })

      assert.equal(refreshToken.userId, "usr_1")
      assert.equal(refreshToken.revokedAt, null)
      assert.equal(refreshToken.isRevoked, false)
      assert.equal(refreshToken.isExpired(), false)
      const ttl = refreshToken.expiresAt.getTime() - refreshToken.createdAt.getTime()
      assert.equal(ttl, 7 * DAY_IN_MS)
      assert.ok(refreshToken.createdAt.getTime() >= before)
    })

    it("persiste só o hash SHA-256 do valor entregue ao cliente", () => {
      const { refreshToken, token } = RefreshToken.issue({ userId: "usr_1", expiresInDays: 7 })

      assert.notEqual(refreshToken.tokenHash, token)
      assert.equal(refreshToken.tokenHash, RefreshToken.hash(token))
      assert.match(refreshToken.tokenHash, /^[0-9a-f]{64}$/)
    })

    it("gera valores aleatórios e distintos a cada emissão", () => {
      const first = RefreshToken.issue({ userId: "usr_1", expiresInDays: 7 })
      const second = RefreshToken.issue({ userId: "usr_1", expiresInDays: 7 })

      assert.match(first.token, /^[\w-]{43}$/)
      assert.notEqual(first.token, second.token)
      assert.notEqual(first.refreshToken.id, second.refreshToken.id)
    })
  })

  it("isExpired compara a validade com o instante informado", () => {
    const { refreshToken } = RefreshToken.issue({ userId: "usr_1", expiresInDays: 1 })

    assert.equal(refreshToken.isExpired(new Date(refreshToken.expiresAt.getTime() - 1)), false)
    assert.equal(refreshToken.isExpired(refreshToken.expiresAt), true)
  })

  it("isRevoked reflete o preenchimento de revokedAt", () => {
    const { refreshToken } = RefreshToken.issue({ userId: "usr_1", expiresInDays: 1 })

    assert.equal(new RefreshToken({ ...refreshToken, revokedAt: new Date() }).isRevoked, true)
  })
})

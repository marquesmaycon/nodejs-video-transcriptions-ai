import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { Session } from "#/modules/users/domain/session.ts"

const DAY_IN_MS = 24 * 60 * 60 * 1000

describe("Session", () => {
  describe("start", () => {
    it("abre uma sessão do usuário válida pelo número de dias informado", () => {
      const before = Date.now()
      const { session } = Session.start({ userId: "usr_1", expiresInDays: 7 })

      assert.equal(session.userId, "usr_1")
      assert.equal(session.isExpired(), false)
      assert.equal(session.expiresAt.getTime() - session.updatedAt.getTime(), 7 * DAY_IN_MS)
      assert.equal(session.createdAt, session.updatedAt)
      assert.ok(session.createdAt.getTime() >= before)
    })

    it("guarda só o hash SHA-256 do refresh token entregue ao cliente", () => {
      const { session, refreshToken } = Session.start({ userId: "usr_1", expiresInDays: 7 })

      assert.notEqual(session.refreshTokenHash, refreshToken)
      assert.equal(session.refreshTokenHash, Session.hashRefreshToken(refreshToken))
      assert.match(session.refreshTokenHash, /^[0-9a-f]{64}$/)
    })

    it("gera jti e refresh token aleatórios e distintos a cada sessão", () => {
      const first = Session.start({ userId: "usr_1", expiresInDays: 7 })
      const second = Session.start({ userId: "usr_1", expiresInDays: 7 })

      assert.match(first.refreshToken, /^[\w-]{43}$/)
      assert.notEqual(first.refreshToken, second.refreshToken)
      assert.notEqual(first.session.jti, second.session.jti)
    })
  })

  describe("rotate", () => {
    it("troca jti e refresh token, mantendo o usuário e o início da sessão", () => {
      const { session, refreshToken } = Session.start({ userId: "usr_1", expiresInDays: 7 })

      const rotated = session.rotate(7)

      assert.equal(rotated.session.userId, "usr_1")
      assert.equal(rotated.session.createdAt, session.createdAt)
      assert.notEqual(rotated.session.jti, session.jti)
      assert.notEqual(rotated.refreshToken, refreshToken)
      assert.equal(rotated.session.refreshTokenHash, Session.hashRefreshToken(rotated.refreshToken))
    })

    it("reconta a validade a partir da renovação", () => {
      const { session } = Session.start({ userId: "usr_1", expiresInDays: 7 })
      const old = new Session({ ...session, expiresAt: new Date(Date.now() + 1000) })

      const { session: rotated } = old.rotate(7)

      assert.equal(rotated.expiresAt.getTime() - rotated.updatedAt.getTime(), 7 * DAY_IN_MS)
    })
  })

  it("isExpired compara a validade com o instante informado", () => {
    const { session } = Session.start({ userId: "usr_1", expiresInDays: 1 })

    assert.equal(session.isExpired(new Date(session.expiresAt.getTime() - 1)), false)
    assert.equal(session.isExpired(session.expiresAt), true)
  })

  it("isCurrentAccessToken aceita só o jti atual da sessão", () => {
    const { session } = Session.start({ userId: "usr_1", expiresInDays: 1 })

    assert.equal(session.isCurrentAccessToken(session.jti), true)
    assert.equal(session.isCurrentAccessToken(session.rotate(1).session.jti), false)
  })
})

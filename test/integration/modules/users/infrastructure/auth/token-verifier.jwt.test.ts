import assert from "node:assert/strict"
import { describe, it } from "node:test"

import jwt from "jsonwebtoken"

import { env } from "#/env.ts"
import { generateJwt } from "#/modules/users/infrastructure/auth/token-generator.jwt.ts"
import { verifyJwt } from "#/modules/users/infrastructure/auth/token-verifier.jwt.ts"

describe("verifyJwt", () => {
  it("devolve o usuário e o jti de um token emitido por generateJwt", () => {
    assert.deepEqual(verifyJwt(generateJwt({ userId: "usr_1", jti: "jti_1" })), { userId: "usr_1", jti: "jti_1" })
  })

  it("grava o jti no claim padrão do JWT", () => {
    assert.equal(jwt.decode(generateJwt({ userId: "usr_1", jti: "jti_1" }), { json: true })?.jti, "jti_1")
  })

  for (const [description, token] of [
    ["malformado", "nao-e-um-jwt"],
    [
      "assinado com outro segredo",
      jwt.sign({}, "outro-segredo-com-pelo-menos-32-chars", { subject: "usr_1", jwtid: "jti_1" })
    ],
    [
      "expirado",
      jwt.sign({ exp: Math.floor(Date.now() / 1000) - 60 }, env.JWT_SECRET, { subject: "usr_1", jwtid: "jti_1" })
    ],
    ["sem o claim sub", jwt.sign({}, env.JWT_SECRET, { jwtid: "jti_1" })],
    ["sem o claim jti", jwt.sign({}, env.JWT_SECRET, { subject: "usr_1" })],
    [
      "com algoritmo diferente de HS256",
      jwt.sign({}, env.JWT_SECRET, { subject: "usr_1", jwtid: "jti_1", algorithm: "HS512" })
    ],
    ["sem assinatura (alg none)", jwt.sign({}, "", { subject: "usr_1", jwtid: "jti_1", algorithm: "none" })]
  ] as const) {
    it(`devolve null para um token ${description}`, () => {
      assert.equal(verifyJwt(token), null)
    })
  }
})

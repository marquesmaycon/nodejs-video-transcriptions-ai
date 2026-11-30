import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { createVideoBodySchema, videoParamsSchema } from "#/modules/videos/interfaces/http/schemas/schemas.ts"

describe("createVideoBodySchema", () => {
  for (const url of ["https://example.com/videos/abc123", "http://example.com/watch?v=abc123"]) {
    it(`aceita a URL ${url}`, () => {
      assert.deepEqual(createVideoBodySchema.parse({ url }), { url })
    })
  }

  for (const [description, body] of [
    ["sem o campo url", {}],
    ["com url que não é string", { url: 123 }],
    ["com texto que não é URL", { url: "não é uma url" }],
    ["com protocolo diferente de http(s)", { url: "ftp://example.com/video.mp4" }]
  ] as const) {
    it(`rejeita o body ${description}`, () => {
      const result = createVideoBodySchema.safeParse(body)

      assert.equal(result.success, false)
      assert.deepEqual(result.error?.issues[0]?.path, ["url"])
    })
  }

  it("usa a mensagem de erro customizada para URLs inválidas", () => {
    const result = createVideoBodySchema.safeParse({ url: "ftp://example.com/video.mp4" })

    assert.equal(result.error?.issues[0]?.message, 'O campo "url" deve ser uma URL http(s) válida.')
  })
})

describe("videoParamsSchema", () => {
  it("aceita um id não vazio", () => {
    assert.deepEqual(videoParamsSchema.parse({ id: "abc" }), { id: "abc" })
  })

  it("rejeita id vazio com a mensagem customizada", () => {
    const result = videoParamsSchema.safeParse({ id: "" })

    assert.equal(result.success, false)
    assert.equal(result.error?.issues[0]?.message, 'O parâmetro "id" é obrigatório.')
  })
})

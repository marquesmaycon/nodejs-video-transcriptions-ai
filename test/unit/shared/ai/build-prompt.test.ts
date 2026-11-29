import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { buildPrompt } from "#/shared/ai/build-prompt.ts"

describe("buildPrompt", () => {
  it("monta uma mensagem do usuário só com texto quando não há arquivos", () => {
    assert.deepEqual(buildPrompt("Olá"), [{ role: "user", content: "Olá" }])
  })

  it("anexa os arquivos antes do texto", () => {
    const prompt = buildPrompt("Transcreva", {
      files: [{ url: "https://example.com/video.mp4", mediaType: "video/mp4" }]
    })

    assert.deepEqual(prompt, [
      {
        role: "user",
        content: [
          { type: "file", data: new URL("https://example.com/video.mp4"), mediaType: "video/mp4" },
          { type: "text", text: "Transcreva" }
        ]
      }
    ])
  })
})

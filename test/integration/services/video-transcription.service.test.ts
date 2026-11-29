import assert from "node:assert/strict"
import { afterEach, describe, it, mock } from "node:test"

import { TranscriptionGenerationError } from "#/errors/transcription-error.ts"
import { mastra } from "#/mastra/index.ts"
import { videoTranscriptionService } from "#/services/video-transcription.service.ts"

const agent = mastra.getAgent("transcriptionAgent")

type GenerateResult = Awaited<ReturnType<typeof agent.generate>>
type SentMessages = { role: string; content: { type: string; data?: URL; mediaType?: string }[] }[]

function mockAgentText(text: string) {
  return mock.method(agent, "generate", async () => ({ text }) as GenerateResult)
}

describe("videoTranscriptionService.generate", () => {
  afterEach(() => {
    mock.restoreAll()
  })

  it("envia o vídeo como arquivo ao agente e retorna o texto sem espaços nas bordas", async () => {
    const generate = mockAgentText("  Olá, mundo.\n")

    const text = await videoTranscriptionService.generate("https://www.youtube.com/watch?v=dQw4w9WgXcQ")

    assert.equal(text, "Olá, mundo.")
    assert.equal(generate.mock.callCount(), 1)

    const [messages] = generate.mock.calls[0].arguments as unknown as [SentMessages]
    const filePart = messages[0]?.content.find((part) => part.type === "file")
    assert.equal(messages[0]?.role, "user")
    assert.equal(filePart?.data?.toString(), "https://www.youtube.com/watch?v=dQw4w9WgXcQ")
    assert.equal(filePart?.mediaType, "video/mp4")
  })

  it("lança TranscriptionGenerationError com a causa original quando o agente falha", async () => {
    const cause = new Error("quota exceeded")
    mock.method(agent, "generate", async () => {
      throw cause
    })

    await assert.rejects(videoTranscriptionService.generate("https://example.com/v.mp4"), (error) => {
      assert.ok(error instanceof TranscriptionGenerationError)
      assert.equal(error.cause, cause)
      return true
    })
  })

  it("lança TranscriptionGenerationError quando o modelo retorna texto vazio", async () => {
    mockAgentText("   ")

    await assert.rejects(videoTranscriptionService.generate("https://example.com/v.mp4"), TranscriptionGenerationError)
  })
})

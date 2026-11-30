import assert from "node:assert/strict"
import { afterEach, describe, it, mock } from "node:test"

import { NO_SPEECH_CONTENT } from "#/modules/transcriptions/domain/services/transcription-content.ts"
import type { TranscriptionSegment } from "#/modules/transcriptions/domain/transcription-segment.ts"
import { TranscriptionGenerationError } from "#/modules/transcriptions/infrastructure/ai/errors.ts"
import { generateTranscription } from "#/modules/transcriptions/infrastructure/ai/transcription-generator.mastra.ts"
import { mastra } from "#/shared/ai/mastra.ts"

const agent = mastra.getAgent("transcriptionAgent")

type GenerateResult = Awaited<ReturnType<typeof agent.generate>>
type SentMessages = { role: string; content: { type: string; data?: URL; mediaType?: string }[] }[]
type SentOptions = { structuredOutput?: { schema?: unknown } }

function mockAgentSegments(segments: TranscriptionSegment[] | undefined) {
  return mock.method(agent, "generate", async () => ({ object: segments && { segments } }) as unknown as GenerateResult)
}

describe("generateTranscription", () => {
  afterEach(() => {
    mock.restoreAll()
  })

  it("envia o vídeo como arquivo ao agente pedindo saída estruturada", async () => {
    const generate = mockAgentSegments([{ start_seconds: 0, text: "Olá, mundo." }])

    await generateTranscription("https://www.youtube.com/watch?v=dQw4w9WgXcQ")

    assert.equal(generate.mock.callCount(), 1)
    const [messages, options] = generate.mock.calls[0].arguments as unknown as [SentMessages, SentOptions]
    const filePart = messages[0]?.content.find((part) => part.type === "file")
    assert.equal(messages[0]?.role, "user")
    assert.equal(filePart?.data?.toString(), "https://www.youtube.com/watch?v=dQw4w9WgXcQ")
    assert.equal(filePart?.mediaType, "video/mp4")
    assert.ok(options?.structuredOutput?.schema)
  })

  it("ordena os segmentos, remove espaços e trechos vazios e monta o texto corrido", async () => {
    mockAgentSegments([
      { start_seconds: 30, text: " Segundo trecho. " },
      { start_seconds: 10, text: "   " },
      { start_seconds: 0, text: "Primeiro trecho." }
    ])

    const result = await generateTranscription("https://example.com/v.mp4")

    assert.deepEqual(result, {
      content: "Primeiro trecho.\n\nSegundo trecho.",
      segments: [
        { start_seconds: 0, text: "Primeiro trecho." },
        { start_seconds: 30, text: "Segundo trecho." }
      ]
    })
  })

  it("retorna [SEM FALA] e nenhum segmento quando o vídeo não tem fala", async () => {
    mockAgentSegments([])

    const result = await generateTranscription("https://example.com/v.mp4")

    assert.deepEqual(result, { content: NO_SPEECH_CONTENT, segments: [] })
  })

  it("lança TranscriptionGenerationError com a causa original quando o agente falha", async () => {
    const cause = new Error("quota exceeded")
    mock.method(agent, "generate", async () => {
      throw cause
    })

    await assert.rejects(generateTranscription("https://example.com/v.mp4"), (error) => {
      assert.ok(error instanceof TranscriptionGenerationError)
      assert.equal(error.cause, cause)
      return true
    })
  })

  it("lança TranscriptionGenerationError quando o modelo não retorna o objeto estruturado", async () => {
    mockAgentSegments(undefined)

    await assert.rejects(generateTranscription("https://example.com/v.mp4"), TranscriptionGenerationError)
  })
})

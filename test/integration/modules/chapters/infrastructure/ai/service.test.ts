import assert from "node:assert/strict"
import { afterEach, describe, it, mock } from "node:test"

import { sampleSegments } from "../../../../../helpers/database.ts"
import type { RawChapter } from "#/modules/chapters/domain/generated-chapter.ts"
import { ChaptersGenerationError } from "#/modules/chapters/infrastructure/ai/errors.ts"
import {
  formatSegmentsForPrompt,
  normalizeChapters,
  videoChapterService
} from "#/modules/chapters/infrastructure/ai/service.ts"
import { mastra } from "#/shared/ai/mastra.ts"

const agent = mastra.getAgent("chaptersAgent")

type GenerateResult = Awaited<ReturnType<typeof agent.generate>>
type SentMessages = { role: string; content: string }[]
type SentOptions = { structuredOutput?: { schema?: unknown } }

function mockAgentChapters(chapters: RawChapter[] | undefined) {
  return mock.method(agent, "generate", async () => ({ object: chapters && { chapters } }) as unknown as GenerateResult)
}

describe("videoChapterService.generate", () => {
  afterEach(() => {
    mock.restoreAll()
  })

  it("envia só o texto da transcrição em linhas [mm:ss] pedindo saída estruturada", async () => {
    const generate = mockAgentChapters([{ title: "Introdução", summary: "Abertura.", start_seconds: 0 }])

    await videoChapterService.generate(sampleSegments)

    assert.equal(generate.mock.callCount(), 1)
    const [messages, options] = generate.mock.calls[0].arguments as unknown as [SentMessages, SentOptions]
    assert.equal(messages[0]?.role, "user")
    assert.equal(typeof messages[0]?.content, "string")
    assert.ok(messages[0]?.content.includes("[00:00] Olá, bem-vindos ao curso."))
    assert.ok(messages[0]?.content.includes("[00:45] Agora vamos instalar o Node.js."))
    assert.ok(messages[0]?.content.includes("[02:10] Para encerrar, um resumo do que vimos."))
    assert.ok(options?.structuredOutput?.schema)
  })

  it("retorna os capítulos normalizados e numerados", async () => {
    mockAgentChapters([
      { title: "Instalação", summary: "Instalando o Node.js.", start_seconds: 45 },
      { title: "Introdução", summary: "Abertura.", start_seconds: 3 }
    ])

    const chapters = await videoChapterService.generate(sampleSegments)

    assert.deepEqual(chapters, [
      { position: 0, title: "Introdução", summary: "Abertura.", start_seconds: 0 },
      { position: 1, title: "Instalação", summary: "Instalando o Node.js.", start_seconds: 45 }
    ])
  })

  it("lança ChaptersGenerationError sem chamar o agente quando não há segmentos (vídeo sem fala)", async () => {
    const generate = mockAgentChapters([])

    await assert.rejects(videoChapterService.generate([]), ChaptersGenerationError)
    assert.equal(generate.mock.callCount(), 0)
  })

  it("lança ChaptersGenerationError com a causa original quando o agente falha", async () => {
    const cause = new Error("quota exceeded")
    mock.method(agent, "generate", async () => {
      throw cause
    })

    await assert.rejects(videoChapterService.generate(sampleSegments), (error) => {
      assert.ok(error instanceof ChaptersGenerationError)
      assert.equal(error.cause, cause)
      return true
    })
  })

  it("lança ChaptersGenerationError quando o modelo não retorna capítulos", async () => {
    mockAgentChapters([])
    await assert.rejects(videoChapterService.generate(sampleSegments), ChaptersGenerationError)

    mock.restoreAll()
    mockAgentChapters(undefined)
    await assert.rejects(videoChapterService.generate(sampleSegments), ChaptersGenerationError)
  })
})

describe("normalizeChapters", () => {
  it("ordena, limita ao último trecho, remove tempos repetidos e força o primeiro em 0", () => {
    const chapters = normalizeChapters(
      [
        { title: "Depois do fim", summary: "Tempo além do vídeo.", start_seconds: 999 },
        { title: " Meio ", summary: " Parte central. ", start_seconds: 60 },
        { title: "Meio repetido", summary: "Mesmo tempo.", start_seconds: 60 },
        { title: "Início", summary: "Abertura.", start_seconds: 12 },
        { title: "  ", summary: "Sem título.", start_seconds: 80 }
      ],
      130
    )

    assert.deepEqual(chapters, [
      { position: 0, title: "Início", summary: "Abertura.", start_seconds: 0 },
      { position: 1, title: "Meio", summary: "Parte central.", start_seconds: 60 },
      { position: 2, title: "Depois do fim", summary: "Tempo além do vídeo.", start_seconds: 130 }
    ])
  })
})

describe("formatSegmentsForPrompt", () => {
  it("monta uma linha [mm:ss] texto por segmento", () => {
    assert.equal(
      formatSegmentsForPrompt([
        { start_seconds: 0, text: "Olá." },
        { start_seconds: 3725, text: "Fim." }
      ]),
      "[00:00] Olá.\n[1:02:05] Fim."
    )
  })
})

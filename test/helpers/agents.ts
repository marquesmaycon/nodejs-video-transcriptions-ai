import { mock } from "node:test"

import type { RawChapter } from "#/modules/chapters/domain/generated-chapter.ts"
import type { TranscriptionSegment } from "#/modules/transcriptions/domain/transcription-segment.ts"
import { mastra } from "#/shared/ai/mastra.ts"

type AgentGenerate = (...args: unknown[]) => Promise<unknown>
type SentFilePart = { type: string; data?: URL; mediaType?: string }
type SentMessages = { role: string; content: string | SentFilePart[] }[]
type GenerateMock = { mock: { calls: { arguments: unknown[] }[] } }

/**
 * Substitui o `generate` do agente (sem chamar o Gemini) devolvendo `output()` como saída estruturada.
 * Os adapters de IA reais continuam rodando, então a normalização da resposta também é exercitada.
 */
function mockAgent(name: "transcriptionAgent" | "chaptersAgent", output: () => unknown) {
  const agent = mastra.getAgent(name) as unknown as { generate: AgentGenerate }
  return mock.method(agent, "generate", async () => ({ object: await output() }))
}

/** Mocka o agente de transcrição; `segments` pode ser uma função (para simular efeitos ou erros). */
export function mockTranscriptionAgent(
  segments: TranscriptionSegment[] | (() => Promise<TranscriptionSegment[]> | TranscriptionSegment[])
) {
  return mockAgent("transcriptionAgent", async () => ({
    segments: typeof segments === "function" ? await segments() : segments
  }))
}

/** Mocka o agente de capítulos; `chapters` pode ser uma função (para simular efeitos ou erros). */
export function mockChaptersAgent(chapters: RawChapter[] | (() => Promise<RawChapter[]> | RawChapter[])) {
  return mockAgent("chaptersAgent", async () => ({
    chapters: typeof chapters === "function" ? await chapters() : chapters
  }))
}

function sentMessages(generate: GenerateMock, call: number): SentMessages {
  return generate.mock.calls[call]?.arguments[0] as SentMessages
}

/** URL do vídeo enviada como arquivo ao agente na chamada `call`. */
export function sentVideoUrl(generate: GenerateMock, call = 0) {
  const content = sentMessages(generate, call)[0]?.content
  const filePart = Array.isArray(content) ? content.find((part) => part.type === "file") : undefined
  return filePart?.data?.toString()
}

/** Texto do prompt enviado ao agente na chamada `call`. */
export function sentPromptText(generate: GenerateMock, call = 0) {
  const content = sentMessages(generate, call)[0]?.content
  return typeof content === "string" ? content : ""
}

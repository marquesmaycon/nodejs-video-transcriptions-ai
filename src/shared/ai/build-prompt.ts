import type { MessageListInput } from "@mastra/core/agent/message-list"

/** Arquivo anexado ao prompt (ex.: o vídeo a transcrever), lido pelo modelo a partir da URL. */
export type PromptFile = {
  url: string | URL
  mediaType: string
}

type BuildPromptOptions = {
  files?: PromptFile[]
}

/**
 * Monta o array de mensagens passado a `agent.generate`: uma única mensagem do usuário com a instrução
 * em texto e, se houver, os arquivos anexados antes dela.
 */
export function buildPrompt(text: string, { files = [] }: BuildPromptOptions = {}): MessageListInput {
  if (files.length === 0) return [{ role: "user", content: text }]

  return [
    {
      role: "user",
      content: [
        ...files.map((file) => ({ type: "file" as const, data: new URL(file.url), mediaType: file.mediaType })),
        { type: "text" as const, text }
      ]
    }
  ]
}

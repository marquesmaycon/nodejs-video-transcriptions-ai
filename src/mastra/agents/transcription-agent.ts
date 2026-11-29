import { createGoogleGenerativeAI } from "@ai-sdk/google"
import { Agent } from "@mastra/core/agent"

import { env } from "#/env.ts"

const google = createGoogleGenerativeAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY })

export const transcriptionAgent = new Agent({
  id: "transcription-agent",
  name: "Transcription Agent",
  description: "Gera a transcrição literal da fala de um vídeo.",
  instructions: `
    Você é um transcritor profissional de vídeos.
    Sua tarefa é transcrever, de forma literal e completa, toda a fala presente no vídeo recebido.

    Regras:
    - Transcreva no idioma original falado no vídeo, sem traduzir.
    - Não resuma, não comente, não interprete e não omita trechos.
    - Corrija apenas pontuação e capitalização para facilitar a leitura.
    - Separe o texto em parágrafos quando houver mudança de assunto ou de locutor.
    - Não inclua marcações de tempo, títulos, introduções ou qualquer texto além da transcrição.
    - Se o vídeo não tiver fala, responda exatamente: [SEM FALA]
  `.trim(),
  model: google(env.GEMINI_MODEL)
})

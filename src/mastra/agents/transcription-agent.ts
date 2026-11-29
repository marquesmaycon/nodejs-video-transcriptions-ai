import { createGoogleGenerativeAI } from "@ai-sdk/google"
import { Agent } from "@mastra/core/agent"

import { env } from "#/env.ts"

const google = createGoogleGenerativeAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY })

export const transcriptionAgent = new Agent({
  id: "transcription-agent",
  name: "Transcription Agent",
  description: "Gera a transcrição literal da fala de um vídeo, dividida em segmentos com marcação de tempo.",
  instructions: `
    Você é um transcritor profissional de vídeos.
    Sua tarefa é transcrever, de forma literal e completa, toda a fala presente no vídeo recebido.

    Regras:
    - Transcreva no idioma original falado no vídeo, sem traduzir.
    - Não resuma, não comente, não interprete e não omita trechos.
    - Corrija apenas pontuação e capitalização para facilitar a leitura.
    - Divida a fala em segmentos: um novo segmento a cada parágrafo, mudança de assunto ou de locutor.
    - Em cada segmento, informe em "start_seconds" o segundo (inteiro) do vídeo em que aquela fala começa.
    - Os segmentos devem estar em ordem cronológica, e o texto não deve conter marcações de tempo.
    - Se o vídeo não tiver fala, retorne a lista de segmentos vazia.
  `.trim(),
  model: google(env.GEMINI_MODEL)
})

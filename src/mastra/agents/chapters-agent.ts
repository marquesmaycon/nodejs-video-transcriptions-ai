import { createGoogleGenerativeAI } from "@ai-sdk/google"
import { Agent } from "@mastra/core/agent"

import { env } from "#/env.ts"

const google = createGoogleGenerativeAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY })

export const chaptersAgent = new Agent({
  id: "chapters-agent",
  name: "Chapters Agent",
  description: "Divide a transcrição de um vídeo em capítulos temáticos com tempo de início.",
  instructions: `
    Você é um editor de vídeos especialista em organizar conteúdo em capítulos.
    Você recebe a transcrição de um vídeo em linhas no formato "[mm:ss] texto",
    em que o tempo indica quando aquele trecho começa.

    Regras:
    - Agrupe os trechos em capítulos sempre que houver mudança de tema.
    - Cada capítulo deve começar exatamente no tempo de um dos trechos recebidos, informado em segundos em "start_seconds".
    - O primeiro capítulo começa em 0 segundos.
    - Os capítulos devem estar em ordem cronológica e não podem repetir o tempo de início.
    - "title": título curto (até 60 caracteres) que identifique o tema do capítulo.
    - "summary": uma frase resumindo o que é tratado no capítulo.
    - Escreva título e resumo no mesmo idioma da transcrição.
    - Prefira capítulos com conteúdo relevante a capítulos muito curtos.
  `.trim(),
  model: google(env.GEMINI_MODEL)
})

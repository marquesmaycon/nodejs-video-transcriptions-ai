import { eq } from "drizzle-orm"
import { z } from "zod"

import { db } from "#/db/index.ts"
import { type TranscriptionSegment, videoTranscriptions } from "#/db/schema.ts"
import { TranscriptionGenerationError } from "#/errors/transcription-error.ts"
import { mastra } from "#/mastra/index.ts"

/** Texto salvo em `content` quando o vídeo não tem fala. */
export const NO_SPEECH_CONTENT = "[SEM FALA]"

export type GeneratedTranscription = {
  content: string
  segments: TranscriptionSegment[]
}

const transcriptionOutputSchema = z.object({
  segments: z.array(
    z.object({
      start_seconds: z.number().int().min(0),
      text: z.string()
    })
  )
})

/** Ordena os segmentos por tempo, descarta os vazios e monta o texto corrido. */
function toGeneratedTranscription(rawSegments: TranscriptionSegment[]): GeneratedTranscription {
  const segments = rawSegments
    .map((segment) => ({ start_seconds: segment.start_seconds, text: segment.text.trim() }))
    .filter((segment) => segment.text.length > 0)
    .sort((a, b) => a.start_seconds - b.start_seconds)

  const content = segments.length > 0 ? segments.map((segment) => segment.text).join("\n\n") : NO_SPEECH_CONTENT

  return { content, segments }
}

/**
 * Exposto como objeto para que os testes possam substituir métodos
 * (via `mock.method`), por exemplo `generate`, sem chamar o Gemini.
 */
export const videoTranscriptionService = {
  async findByVideoId(videoId: string) {
    const [transcription] = await db
      .select()
      .from(videoTranscriptions)
      .where(eq(videoTranscriptions.video_id, videoId))
      .limit(1)
    return transcription
  },

  async create(videoId: string, { content, segments }: GeneratedTranscription) {
    const [transcription] = await db
      .insert(videoTranscriptions)
      .values({ video_id: videoId, content, segments })
      .returning()
    return transcription
  },

  /** Substitui o conteúdo da transcrição do vídeo (usado para regerar transcrições antigas, sem tempos). */
  async update(videoId: string, { content, segments }: GeneratedTranscription) {
    const [transcription] = await db
      .update(videoTranscriptions)
      .set({ content, segments })
      .where(eq(videoTranscriptions.video_id, videoId))
      .returning()
    return transcription
  },

  /** Remove a transcrição do vídeo. Retorna `false` se não havia transcrição. */
  async deleteByVideoId(videoId: string) {
    const deleted = await db
      .delete(videoTranscriptions)
      .where(eq(videoTranscriptions.video_id, videoId))
      .returning({ id: videoTranscriptions.id })
    return deleted.length > 0
  },

  /** Envia o vídeo ao agente de transcrição (Mastra + Gemini) e retorna o texto e os segmentos com tempo. */
  async generate(videoUrl: string): Promise<GeneratedTranscription> {
    const agent = mastra.getAgent("transcriptionAgent")

    let segments: TranscriptionSegment[] | undefined
    try {
      const result = await agent.generate(
        [
          {
            role: "user",
            content: [
              { type: "file", data: new URL(videoUrl), mediaType: "video/mp4" },
              { type: "text", text: "Transcreva a fala deste vídeo, dividida em segmentos com marcação de tempo." }
            ]
          }
        ],
        { structuredOutput: { schema: transcriptionOutputSchema } }
      )
      segments = result.object?.segments
    } catch (error) {
      throw new TranscriptionGenerationError("Falha ao gerar a transcrição do vídeo.", { cause: error })
    }

    if (!segments) {
      throw new TranscriptionGenerationError("O modelo não retornou nenhuma transcrição.")
    }

    return toGeneratedTranscription(segments)
  }
}

import { eq } from "drizzle-orm"

import { db } from "#/db/index.ts"
import { videoTranscriptions } from "#/db/schema.ts"
import { TranscriptionGenerationError } from "#/errors/transcription-error.ts"
import { mastra } from "#/mastra/index.ts"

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

  async create(videoId: string, content: string) {
    const [transcription] = await db.insert(videoTranscriptions).values({ video_id: videoId, content }).returning()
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

  /** Envia o vídeo ao agente de transcrição (Mastra + Gemini) e retorna o texto transcrito. */
  async generate(videoUrl: string): Promise<string> {
    const agent = mastra.getAgent("transcriptionAgent")

    let text: string
    try {
      const result = await agent.generate([
        {
          role: "user",
          content: [
            { type: "file", data: new URL(videoUrl), mediaType: "video/mp4" },
            { type: "text", text: "Transcreva a fala deste vídeo." }
          ]
        }
      ])
      text = result.text.trim()
    } catch (error) {
      throw new TranscriptionGenerationError("Falha ao gerar a transcrição do vídeo.", { cause: error })
    }

    if (!text) {
      throw new TranscriptionGenerationError("O modelo não retornou nenhuma transcrição.")
    }

    return text
  }
}

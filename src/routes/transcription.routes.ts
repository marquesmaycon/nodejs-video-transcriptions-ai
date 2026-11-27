import { desc } from "drizzle-orm"
import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import { db } from "../db/index.ts"
import { transcriptions } from "../db/schema.ts"
import { createTranscriptionBodySchema } from "../schemas/transcription.schema.ts"
import { extractYoutubeId } from "../utils/extract-youtube-id.ts"

export const transcriptionRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get("/api/v1/video/transcriptions", async (_request, reply) => {
    const result = await db.select().from(transcriptions).orderBy(desc(transcriptions.created_at))

    return reply.code(200).send(result)
  })

  app.post(
    "/api/v1/video/transcriptions",
    {
      schema: {
        body: createTranscriptionBodySchema
      }
    },
    async (request, reply) => {
      const { url } = request.body

      const [transcription] = await db
        .insert(transcriptions)
        .values({
          content: "Transcrição fake gerada para o vídeo.",
          youtube_url: url,
          youtube_id: extractYoutubeId(url)
        })
        .returning()

      return reply.code(201).send(transcription)
    }
  )
}

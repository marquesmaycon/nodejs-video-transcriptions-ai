import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"
import { nanoid } from "nanoid"

import { type Transcription, transcriptions } from "../models/transcription.ts"
import { createTranscriptionBodySchema } from "../schemas/transcription.schema.ts"
import { extractYoutubeId } from "../utils/extract-youtube-id.ts"

export const transcriptionRoutes: FastifyPluginAsyncZod = async (app) => {
  app.get("/api/v1/video/transcriptions", async (_request, reply) => {
    return reply.code(200).send(transcriptions)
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
      const now = new Date()

      const transcription: Transcription = {
        id: nanoid(),
        content: "Transcrição fake gerada para o vídeo.",
        youtube_url: url,
        youtube_id: extractYoutubeId(url),
        created_at: now,
        updated_at: now
      }

      transcriptions.push(transcription)

      return reply.code(201).send(transcription)
    }
  )
}

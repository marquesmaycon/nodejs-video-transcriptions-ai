import { z } from "zod"

const YOUTUBE_URL_REGEX =
  /^(?:https?:\/\/)?(?:www\.|m\.)?(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)[\w-]{11}(?:[?&#].*)?$/

export const createTranscriptionBodySchema = z.object({
  url: z
    .url({ error: 'O campo "url" deve ser uma URL válida.' })
    .regex(YOUTUBE_URL_REGEX, { error: 'O campo "url" deve ser uma URL válida do YouTube.' })
})

export type CreateTranscriptionBody = z.infer<typeof createTranscriptionBodySchema>

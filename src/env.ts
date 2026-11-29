import "dotenv/config"

import { z } from "zod"

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.url(),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1),
  // Modelo do Gemini usado pelo agente de transcrição (precisa aceitar vídeo como entrada)
  GEMINI_MODEL: z.string().min(1).default("gemini-2.5-flash")
})

export const env = envSchema.parse(process.env)

import "dotenv/config"

import { z } from "zod"

const envSchema = z.object({
  PORT: z.coerce.number().default(3000),
  DATABASE_URL: z.url(),
  // Redis que guarda as sessões ativas (allowlist de tokens)
  REDIS_URL: z.url().default("redis://localhost:6379"),
  GOOGLE_GENERATIVE_AI_API_KEY: z.string().min(1),
  // Modelo do Gemini usado pelo agente de transcrição (precisa aceitar vídeo como entrada)
  GEMINI_MODEL: z.string().min(1).default("gemini-2.5-flash"),
  // Segredo usado para assinar os JWTs de acesso (HS256)
  JWT_SECRET: z.string().min(32),
  // Validade do JWT no formato aceito pelo jsonwebtoken (ex.: "15m", "1h", "1d").
  // Curta de propósito: a sessão é renovada pelo refresh token, sem reenviar as credenciais
  JWT_EXPIRES_IN: z.string().min(1).default("15m"),
  // Validade da sessão (refresh token), em dias: tempo máximo sem renovação antes de exigir novo sign-in
  REFRESH_TOKEN_EXPIRES_IN_DAYS: z.coerce.number().int().positive().default(7),
  // Consome as filas no mesmo processo da API: deploy com um único serviço, sem o worker separado.
  // `stringbool` e não `coerce.boolean`: este trataria o texto "false" como true
  RUN_WORKERS_IN_API: z.stringbool().default(false)
})

export const env = envSchema.parse(process.env)

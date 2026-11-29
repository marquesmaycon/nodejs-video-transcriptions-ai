import { createGoogleGenerativeAI } from "@ai-sdk/google"

import { env } from "#/env.ts"

const google = createGoogleGenerativeAI({ apiKey: env.GOOGLE_GENERATIVE_AI_API_KEY })

/** Modelo Gemini compartilhado pelos agentes. */
export const geminiModel = google(env.GEMINI_MODEL)

import { Mastra } from "@mastra/core"

import { transcriptionAgent } from "#/mastra/agents/transcription-agent.ts"

export const mastra = new Mastra({
  agents: { transcriptionAgent }
})

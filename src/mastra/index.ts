import { Mastra } from "@mastra/core"

import { chaptersAgent } from "#/mastra/agents/chapters-agent.ts"
import { transcriptionAgent } from "#/mastra/agents/transcription-agent.ts"
import { videoChaptersWorkflow } from "#/mastra/workflows/video-chapters-workflow.ts"

export const mastra = new Mastra({
  agents: { transcriptionAgent, chaptersAgent },
  workflows: { videoChaptersWorkflow }
})

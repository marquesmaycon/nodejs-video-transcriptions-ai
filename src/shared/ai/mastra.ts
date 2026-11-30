import { Mastra } from "@mastra/core"

import { chaptersAgent } from "#/modules/chapters/infrastructure/ai/agent.ts"
import { videoChaptersWorkflow } from "#/modules/chapters/infrastructure/ai/workflow.ts"
import { transcriptionAgent } from "#/modules/transcriptions/infrastructure/ai/agent.ts"

export const mastra = new Mastra({
  agents: { transcriptionAgent, chaptersAgent },
  workflows: { videoChaptersWorkflow }
})

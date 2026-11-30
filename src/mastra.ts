import { Mastra } from "@mastra/core"

import { chaptersAgent } from "#/modules/chapters/agent.ts"
import { videoChaptersWorkflow } from "#/modules/chapters/workflow.ts"
import { transcriptionAgent } from "#/modules/transcriptions/agent.ts"

export const mastra = new Mastra({
  agents: { transcriptionAgent, chaptersAgent },
  workflows: { videoChaptersWorkflow }
})

import { Mastra } from "@mastra/core"

import { chaptersAgent } from "#/modules/chapters/chapter.agent.ts"
import { videoChaptersWorkflow } from "#/modules/chapters/chapter.workflow.ts"
import { transcriptionAgent } from "#/modules/transcriptions/transcription.agent.ts"

export const mastra = new Mastra({
  agents: { transcriptionAgent, chaptersAgent },
  workflows: { videoChaptersWorkflow }
})

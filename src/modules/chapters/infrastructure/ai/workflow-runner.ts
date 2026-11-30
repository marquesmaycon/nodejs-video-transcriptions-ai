import type { ChaptersGenerator } from "#/modules/chapters/application/ports/chapters-generator.ts"
import { createChaptersWorkflowContext } from "#/modules/chapters/infrastructure/ai/workflow-context.ts"
import { mastra } from "#/shared/ai/mastra.ts"
import { takeStepError } from "#/shared/ai/step-errors.ts"

/**
 * Implementa o `ChaptersGenerator` com o workflow de capítulos do Mastra (transcrição com tempos → capítulos →
 * persistência), repassando os repositórios aos steps pelo `RequestContext`. Em caso de falha, relança o erro
 * original do step para que o error handler o mapeie (502 da IA, 409 de constraint etc.).
 */
export const runVideoChaptersWorkflow: ChaptersGenerator = async (video, dependencies) => {
  const run = await mastra.getWorkflow("videoChaptersWorkflow").createRun()
  const result = await run.start({
    inputData: { videoId: video.id, videoUrl: video.url },
    requestContext: createChaptersWorkflowContext(dependencies)
  })

  // O Mastra serializa o erro em `result.error`; o original (com a classe) fica guardado pelos steps
  const stepError = takeStepError(run.runId)
  if (result.status === "failed") throw stepError ?? result.error
  if (result.status !== "success") {
    throw new Error(`O workflow de capítulos terminou com status "${result.status}".`)
  }
}

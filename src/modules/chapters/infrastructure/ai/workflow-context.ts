import { RequestContext } from "@mastra/core/request-context"

import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"

/** Dependências injetadas no workflow de capítulos (via `RequestContext` do Mastra). */
export type ChaptersWorkflowDependencies = {
  transcriptionRepository: TranscriptionRepository
  chapterRepository: ChapterRepository
}

export function createChaptersWorkflowContext(dependencies: ChaptersWorkflowDependencies) {
  const context = new RequestContext()
  context.set("transcriptionRepository", dependencies.transcriptionRepository)
  context.set("chapterRepository", dependencies.chapterRepository)
  return context
}

/** Lê uma dependência do contexto do workflow, falhando de forma explícita se ela não foi injetada. */
export function getWorkflowDependency<K extends keyof ChaptersWorkflowDependencies>(
  context: RequestContext,
  key: K
): ChaptersWorkflowDependencies[K] {
  const dependency = context.get(key) as ChaptersWorkflowDependencies[K] | undefined
  if (!dependency) {
    throw new Error(`Dependência "${key}" não foi injetada no workflow de capítulos.`)
  }
  return dependency
}

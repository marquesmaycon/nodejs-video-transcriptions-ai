/**
 * O Mastra serializa o erro de um step ao montar `result.error`, perdendo a classe original
 * (`TranscriptionGenerationError`, `DrizzleQueryError`...) de que o error handler precisa para
 * responder 502/409. Os steps guardam aqui o erro original por `runId` e quem executou o workflow o recupera.
 */
const stepErrors = new Map<string, unknown>()

/** Executa o corpo do step guardando o erro original, se houver, antes de repassá-lo ao Mastra. */
export async function captureStepError<T>(runId: string, body: () => Promise<T>): Promise<T> {
  try {
    return await body()
  } catch (error) {
    stepErrors.set(runId, error)
    throw error
  }
}

/** Devolve (e esquece) o erro original guardado para a execução. */
export function takeStepError(runId: string): unknown {
  const error = stepErrors.get(runId)
  stepErrors.delete(runId)
  return error
}

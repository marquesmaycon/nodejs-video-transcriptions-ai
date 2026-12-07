/**
 * Espera `condition` ficar verdadeira, verificando a cada `interval` ms.
 * Para efeitos assíncronos que a resposta não espera (fire and forget, background jobs).
 */
export async function waitUntil(
  condition: () => Promise<boolean> | boolean,
  { timeout = 5000, interval = 20 }: { timeout?: number; interval?: number } = {}
) {
  const deadline = Date.now() + timeout
  while (!(await condition())) {
    if (Date.now() > deadline) throw new Error(`Condição não atendida em ${timeout}ms.`)
    await new Promise((resolve) => setTimeout(resolve, interval))
  }
}

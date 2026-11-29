/** Comparador para `sort`: ordena trechos e capítulos pelo segundo em que começam no vídeo. */
export function byStartSeconds(a: { start_seconds: number }, b: { start_seconds: number }): number {
  return a.start_seconds - b.start_seconds
}

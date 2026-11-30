/** Serviço de domínio para identificar o vídeo na plataforma de origem. */
export const videoIdService = {
  /**
   * Extrai o identificador do vídeo a partir da URL, sem depender de uma plataforma específica:
   * usa o parâmetro `v` da query string, se existir; senão, o último segmento do caminho sem extensão.
   * Ex.: `/watch?v=abc123` → `abc123`, `/videos/abc123` → `abc123`, `/media/aula-01.mp4` → `aula-01`.
   */
  extractFromUrl(url: string): string {
    let parsed: URL
    try {
      parsed = new URL(url)
    } catch {
      return ""
    }

    const fromQuery = parsed.searchParams.get("v")
    if (fromQuery) return fromQuery

    const lastSegment = parsed.pathname.split("/").filter(Boolean).at(-1) ?? ""

    return decodeURIComponent(lastSegment).replace(/\.[^.]+$/, "")
  }
}

const pad = (value: number) => String(value).padStart(2, "0")

/** Converte segundos em `mm:ss` (ou `h:mm:ss` a partir de uma hora), no formato usado em capítulos do YouTube. */
export function formatTimestamp(totalSeconds: number): string {
  const seconds = Math.max(0, Math.floor(totalSeconds))
  const hours = Math.floor(seconds / 3600)
  const minutes = Math.floor((seconds % 3600) / 60)
  const rest = seconds % 60

  return hours > 0 ? `${hours}:${pad(minutes)}:${pad(rest)}` : `${pad(minutes)}:${pad(rest)}`
}

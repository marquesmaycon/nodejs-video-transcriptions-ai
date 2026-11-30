import type { TranscriptionContent } from "#/modules/transcriptions/domain/transcription.ts"
import type { TranscriptionSegment } from "#/modules/transcriptions/domain/transcription-segment.ts"
import { byStartSeconds } from "#/shared/utils/by-start-seconds.ts"

/** Texto salvo em `content` quando o vídeo não tem fala. */
export const NO_SPEECH_CONTENT = "[SEM FALA]"

/** Monta o conteúdo da transcrição: ordena os segmentos por tempo, descarta os vazios e junta o texto corrido. */
export function buildTranscriptionContent(rawSegments: TranscriptionSegment[]): TranscriptionContent {
  const segments = rawSegments
    .map((segment) => ({ start_seconds: segment.start_seconds, text: segment.text.trim() }))
    .filter((segment) => segment.text.length > 0)
    .sort(byStartSeconds)

  const content = segments.length > 0 ? segments.map((segment) => segment.text).join("\n\n") : NO_SPEECH_CONTENT

  return { content, segments }
}

import type { TranscriptionContent } from "#/modules/transcriptions/domain/transcription.ts"

/** Gera a transcrição (texto e segmentos com tempo) da fala de um vídeo. */
export type TranscriptionGenerator = (videoUrl: string) => Promise<TranscriptionContent>

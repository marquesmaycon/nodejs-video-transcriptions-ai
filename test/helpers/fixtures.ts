import type { TranscriptionSegment } from "#/modules/transcriptions/domain/transcription-segment.ts"

// Dados de exemplo sem efeitos colaterais: importar este arquivo não abre conexão com Postgres nem Redis

/** Segmentos simulados de uma transcrição com marcação de tempo. */
export const sampleSegments: TranscriptionSegment[] = [
  { start_seconds: 0, text: "Olá, bem-vindos ao curso." },
  { start_seconds: 45, text: "Agora vamos instalar o Node.js." },
  { start_seconds: 130, text: "Para encerrar, um resumo do que vimos." }
]

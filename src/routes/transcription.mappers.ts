import type { NewTranscription, Transcription } from "../db/schema.ts"
import type { ErrorResponse } from "../schemas/error.schema.ts"
import { extractYoutubeId } from "../utils/extract-youtube-id.ts"

export const transcriptionNotFoundResponse: ErrorResponse = {
  error: "NOT_FOUND",
  message: "Transcrição não encontrada.",
  statusCode: 404
}

/**
 * Migração youtube_* → video_* (fase "expand"): toda escrita grava nas colunas
 * legadas e nas novas, independente da versão da API.
 */
export function buildTranscriptionValues(url: string): NewTranscription {
  const videoId = extractYoutubeId(url)

  return {
    content: "Transcrição fake gerada para o vídeo.",
    youtube_url: url,
    youtube_id: videoId,
    video_url: url,
    video_id: videoId
  }
}

/** Contrato v1: expõe apenas youtube_* (colunas NOT NULL, sempre preenchidas). */
export function toTranscriptionV1(row: Transcription) {
  return {
    id: row.id,
    content: row.content,
    youtube_url: row.youtube_url,
    youtube_id: row.youtube_id,
    created_at: row.created_at,
    updated_at: row.updated_at
  }
}

/** Contrato v2: expõe apenas video_*, com fallback para as colunas legadas. */
export function toTranscriptionV2(row: Transcription) {
  return {
    id: row.id,
    content: row.content,
    video_url: row.video_url ?? row.youtube_url,
    video_id: row.video_id ?? row.youtube_id,
    created_at: row.created_at,
    updated_at: row.updated_at
  }
}

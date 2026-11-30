import assert from "node:assert/strict"
import { describe, it } from "node:test"

import {
  buildTranscriptionContent,
  NO_SPEECH_CONTENT
} from "#/modules/transcriptions/domain/services/transcription-content.ts"

describe("buildTranscriptionContent", () => {
  it("ordena os segmentos, remove espaços e trechos vazios e monta o texto corrido", () => {
    const result = buildTranscriptionContent([
      { start_seconds: 30, text: " Segundo trecho. " },
      { start_seconds: 10, text: "   " },
      { start_seconds: 0, text: "Primeiro trecho." }
    ])

    assert.deepEqual(result, {
      content: "Primeiro trecho.\n\nSegundo trecho.",
      segments: [
        { start_seconds: 0, text: "Primeiro trecho." },
        { start_seconds: 30, text: "Segundo trecho." }
      ]
    })
  })

  it("retorna [SEM FALA] e nenhum segmento quando não há fala", () => {
    assert.deepEqual(buildTranscriptionContent([]), { content: NO_SPEECH_CONTENT, segments: [] })
    assert.deepEqual(buildTranscriptionContent([{ start_seconds: 0, text: "  " }]), {
      content: NO_SPEECH_CONTENT,
      segments: []
    })
  })
})

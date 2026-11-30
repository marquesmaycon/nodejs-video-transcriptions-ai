import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { normalizeChapters } from "#/modules/chapters/domain/services/chapter-normalization.ts"

describe("normalizeChapters", () => {
  it("ordena, limita ao último trecho, remove tempos repetidos e força o primeiro em 0", () => {
    const chapters = normalizeChapters(
      [
        { title: "Depois do fim", summary: "Tempo além do vídeo.", start_seconds: 999 },
        { title: " Meio ", summary: " Parte central. ", start_seconds: 60 },
        { title: "Meio repetido", summary: "Mesmo tempo.", start_seconds: 60 },
        { title: "Início", summary: "Abertura.", start_seconds: 12 },
        { title: "  ", summary: "Sem título.", start_seconds: 80 }
      ],
      130
    )

    assert.deepEqual(chapters, [
      { position: 0, title: "Início", summary: "Abertura.", start_seconds: 0 },
      { position: 1, title: "Meio", summary: "Parte central.", start_seconds: 60 },
      { position: 2, title: "Depois do fim", summary: "Tempo além do vídeo.", start_seconds: 130 }
    ])
  })

  it("retorna lista vazia quando não há capítulos com título", () => {
    assert.deepEqual(normalizeChapters([{ title: " ", summary: "Sem título.", start_seconds: 10 }], 60), [])
    assert.deepEqual(normalizeChapters([], 60), [])
  })
})

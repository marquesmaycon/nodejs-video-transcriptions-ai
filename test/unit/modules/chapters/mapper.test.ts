import assert from "node:assert/strict"
import { describe, it } from "node:test"

import type { VideoChapter } from "#/modules/chapters/infrastructure/storage/table.ts"
import { toVideoChapter } from "#/modules/chapters/mapper.ts"

describe("video-chapter.mapper", () => {
  describe("toVideoChapter", () => {
    const created_at = new Date("2026-01-01T00:00:00.000Z")
    const updated_at = new Date("2026-01-02T00:00:00.000Z")
    const row: VideoChapter = {
      id: "ch_1",
      video_id: "vid_1",
      position: 1,
      title: "Instalação",
      summary: "Instalando o Node.js.",
      start_seconds: 95,
      created_at,
      updated_at
    }

    it("mapeia a linha do banco para o formato da API, com start_time formatado", () => {
      assert.deepEqual(toVideoChapter(row), {
        id: "ch_1",
        video_id: "vid_1",
        position: 1,
        title: "Instalação",
        summary: "Instalando o Node.js.",
        start_seconds: 95,
        start_time: "01:35",
        created_at,
        updated_at
      })
    })

    it("não vaza colunas extras da linha", () => {
      const withExtra = { ...row, coluna_interna: "segredo" } as VideoChapter

      assert.ok(!("coluna_interna" in toVideoChapter(withExtra)))
    })
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { ReturnChapterDTO } from "#/modules/chapters/application/dto/return-chapter.dto.ts"
import { toVideoChapter } from "#/modules/chapters/interfaces/http/mapper.ts"

describe("video-chapter.mapper", () => {
  describe("toVideoChapter", () => {
    it("mapeia o DTO de saída para o formato da API, com start_time formatado", () => {
      const createdAt = new Date("2026-01-01T00:00:00.000Z")
      const updatedAt = new Date("2026-01-02T00:00:00.000Z")
      const chapter = new ReturnChapterDTO({
        id: "ch_1",
        videoId: "vid_1",
        position: 1,
        title: "Instalação",
        summary: "Instalando o Node.js.",
        startSeconds: 95,
        createdAt,
        updatedAt
      })

      assert.deepEqual(toVideoChapter(chapter), {
        id: "ch_1",
        video_id: "vid_1",
        position: 1,
        title: "Instalação",
        summary: "Instalando o Node.js.",
        start_seconds: 95,
        start_time: "01:35",
        created_at: createdAt,
        updated_at: updatedAt
      })
    })
  })
})

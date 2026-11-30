import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { Chapter } from "#/modules/chapters/domain/chapter.ts"

describe("Chapter", () => {
  describe("create", () => {
    it("gera id e timestamps e guarda os dados do capítulo", () => {
      const chapter = Chapter.create({
        videoId: "vid_1",
        position: 0,
        title: "Introdução",
        summary: "Apresentação do vídeo.",
        startSeconds: 0
      })

      assert.ok(chapter.id.length > 0)
      assert.equal(chapter.videoId, "vid_1")
      assert.equal(chapter.position, 0)
      assert.equal(chapter.title, "Introdução")
      assert.equal(chapter.summary, "Apresentação do vídeo.")
      assert.equal(chapter.startSeconds, 0)
      assert.equal(chapter.updatedAt.getTime(), chapter.createdAt.getTime())
    })
  })

  describe("constructor", () => {
    it("reconstrói o capítulo com os valores informados", () => {
      const props = {
        id: "ch_1",
        videoId: "vid_1",
        position: 1,
        title: "Instalação",
        summary: "Instalando o Node.js.",
        startSeconds: 95,
        createdAt: new Date("2026-01-01T00:00:00.000Z"),
        updatedAt: new Date("2026-01-02T00:00:00.000Z")
      }

      const chapter = new Chapter(props)

      assert.ok(chapter instanceof Chapter)
      assert.deepEqual({ ...chapter }, props)
    })
  })
})

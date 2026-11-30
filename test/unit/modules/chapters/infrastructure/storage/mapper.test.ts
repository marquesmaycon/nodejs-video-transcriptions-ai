import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { Chapter } from "#/modules/chapters/domain/chapter.ts"
import { toPersistence } from "#/modules/chapters/infrastructure/storage/mapper.ts"
import type { ChapterRow } from "#/modules/chapters/infrastructure/storage/tables.ts"

const row: ChapterRow = {
  id: "ch_1",
  video_id: "vid_1",
  position: 1,
  title: "Instalação",
  summary: "Instalando o Node.js.",
  start_seconds: 95,
  created_at: new Date("2026-01-01T00:00:00.000Z"),
  updated_at: new Date("2026-01-02T00:00:00.000Z")
}

describe("chapter storage mapper", () => {
  it("Chapter.toEntity converte a linha na entidade", () => {
    const chapter = Chapter.toEntity(row)

    assert.ok(chapter instanceof Chapter)
    assert.equal(chapter.id, row.id)
    assert.equal(chapter.videoId, row.video_id)
    assert.equal(chapter.position, row.position)
    assert.equal(chapter.title, row.title)
    assert.equal(chapter.summary, row.summary)
    assert.equal(chapter.startSeconds, row.start_seconds)
    assert.equal(chapter.createdAt, row.created_at)
    assert.equal(chapter.updatedAt, row.updated_at)
  })

  it("toPersistence faz o caminho inverso de toEntity", () => {
    assert.deepEqual(toPersistence(Chapter.toEntity(row)), row)
  })
})

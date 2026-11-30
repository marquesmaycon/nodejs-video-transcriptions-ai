import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { CreateVideoChaptersDTO } from "#/modules/chapters/application/dto/create-video-chapters.dto.ts"
import { DeleteVideoChaptersDTO } from "#/modules/chapters/application/dto/delete-video-chapters.dto.ts"
import { ListVideoChaptersDTO } from "#/modules/chapters/application/dto/list-video-chapters.dto.ts"
import { ReturnChapterDTO } from "#/modules/chapters/application/dto/return-chapter.dto.ts"
import { Chapter } from "#/modules/chapters/domain/chapter.ts"

describe("chapters DTOs", () => {
  it("DTOs de entrada guardam o videoId", () => {
    assert.equal(new CreateVideoChaptersDTO({ videoId: "vid_1" }).videoId, "vid_1")
    assert.equal(new ListVideoChaptersDTO({ videoId: "vid_2" }).videoId, "vid_2")
    assert.equal(new DeleteVideoChaptersDTO({ videoId: "vid_3" }).videoId, "vid_3")
  })

  describe("ReturnChapterDTO.fromEntity", () => {
    it("converte a entidade num DTO, sem devolver a própria entidade", () => {
      const createdAt = new Date("2026-01-01T00:00:00.000Z")
      const updatedAt = new Date("2026-01-02T00:00:00.000Z")
      const props = {
        id: "ch_1",
        videoId: "vid_1",
        position: 0,
        title: "Introdução",
        summary: "Apresentação.",
        startSeconds: 0,
        createdAt,
        updatedAt
      }

      const dto = ReturnChapterDTO.fromEntity(new Chapter(props))

      assert.ok(dto instanceof ReturnChapterDTO)
      assert.ok(!(dto instanceof Chapter))
      assert.deepEqual({ ...dto }, props)
    })
  })
})

import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { CreateVideoChaptersUseCase } from "#/modules/chapters/application/create-video-chapters.use-case.ts"
import { DeleteVideoChaptersUseCase } from "#/modules/chapters/application/delete-video-chapters.use-case.ts"
import { CreateVideoChaptersDTO } from "#/modules/chapters/application/dto/create-video-chapters.dto.ts"
import { DeleteVideoChaptersDTO } from "#/modules/chapters/application/dto/delete-video-chapters.dto.ts"
import { ListVideoChaptersDTO } from "#/modules/chapters/application/dto/list-video-chapters.dto.ts"
import { ReturnChapterDTO } from "#/modules/chapters/application/dto/return-chapter.dto.ts"
import { ChaptersAlreadyExistError, ChaptersNotFoundError } from "#/modules/chapters/application/exceptions.ts"
import { ListVideoChaptersUseCase } from "#/modules/chapters/application/list-video-chapters.use-case.ts"
import { Chapter } from "#/modules/chapters/domain/chapter.ts"
import type { ChapterRepository } from "#/modules/chapters/infrastructure/storage/repository.ts"
import type { TranscriptionRepository } from "#/modules/transcriptions/infrastructure/storage/repository.ts"
import type { GetVideoByIdDTO } from "#/modules/videos/application/dto/get-video-by-id.dto.ts"
import { ReturnVideoDTO } from "#/modules/videos/application/dto/return-video.dto.ts"
import { VideoNotFoundError } from "#/modules/videos/application/exceptions.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

function makeGetVideoById(video?: ReturnVideoDTO): UseCase<GetVideoByIdDTO, ReturnVideoDTO> {
  return {
    execute: async ({ videoId }) => {
      if (!video || video.id !== videoId) throw new VideoNotFoundError()
      return video
    }
  }
}

const video = new ReturnVideoDTO({
  id: "vid_1",
  url: "https://example.com/videos/abc123",
  externalId: "abc123",
  createdAt: new Date("2026-01-01T00:00:00.000Z"),
  updatedAt: new Date("2026-01-01T00:00:00.000Z")
})

function makeChapterRepository(chapters: Chapter[] = []): ChapterRepository {
  return {
    listByVideoId: async (videoId) => chapters.filter((chapter) => chapter.videoId === videoId),
    createMany: async (created) => {
      chapters.push(...created)
      return created
    },
    deleteByVideoId: async (videoId) => {
      const before = chapters.length
      chapters.splice(0, chapters.length, ...chapters.filter((chapter) => chapter.videoId !== videoId))
      return chapters.length < before
    }
  }
}

const transcriptionRepository: TranscriptionRepository = {
  findByVideoId: async () => undefined,
  create: async (transcription) => transcription,
  update: async (transcription) => transcription,
  deleteByVideoId: async () => false
}

function makeChapter(position: number) {
  return Chapter.create({
    videoId: video.id,
    position,
    title: `Capítulo ${position}`,
    summary: "Resumo.",
    startSeconds: position * 60
  })
}

describe("chapters use cases", () => {
  describe("CreateVideoChaptersUseCase", () => {
    it("gera os capítulos, lê os salvos no repositório e os devolve como ReturnChapterDTO", async () => {
      const generated = [makeChapter(0), makeChapter(1)]
      const chapterRepository = makeChapterRepository()
      let receivedVideo: { id: string; url: string } | undefined
      let receivedRepository: ChapterRepository | undefined
      const useCase = new CreateVideoChaptersUseCase({
        getVideoById: makeGetVideoById(video),
        transcriptionRepository,
        chapterRepository,
        // Simula o workflow: salva os capítulos pelo repositório recebido, sem devolver nada
        generateVideoChapters: async (target, dependencies) => {
          receivedVideo = target
          receivedRepository = dependencies.chapterRepository
          await dependencies.chapterRepository.createMany(generated)
        }
      })

      const result = await useCase.execute(new CreateVideoChaptersDTO({ videoId: video.id }))

      assert.equal(receivedVideo, video)
      assert.equal(receivedRepository, chapterRepository)
      assert.equal(result.length, 2)
      assert.ok(result.every((chapter) => chapter instanceof ReturnChapterDTO))
      assert.ok(result.every((chapter) => !(chapter instanceof Chapter)))
      assert.deepEqual(
        result.map((chapter) => chapter.id),
        generated.map((chapter) => chapter.id)
      )
    })

    it("lança ChaptersAlreadyExistError sem chamar a IA se já há capítulos", async () => {
      let calls = 0
      const useCase = new CreateVideoChaptersUseCase({
        getVideoById: makeGetVideoById(video),
        transcriptionRepository,
        chapterRepository: makeChapterRepository([makeChapter(0)]),
        generateVideoChapters: async () => {
          calls++
        }
      })

      await assert.rejects(
        useCase.execute(new CreateVideoChaptersDTO({ videoId: video.id })),
        ChaptersAlreadyExistError
      )
      assert.equal(calls, 0)
    })

    it("propaga VideoNotFoundError se o vídeo não existe", async () => {
      const useCase = new CreateVideoChaptersUseCase({
        getVideoById: makeGetVideoById(),
        transcriptionRepository,
        chapterRepository: makeChapterRepository(),
        generateVideoChapters: async () => {}
      })

      await assert.rejects(useCase.execute(new CreateVideoChaptersDTO({ videoId: "x" })), VideoNotFoundError)
    })
  })

  describe("ListVideoChaptersUseCase", () => {
    it("devolve os capítulos como ReturnChapterDTO", async () => {
      const chapters = [makeChapter(0), makeChapter(1)]
      const useCase = new ListVideoChaptersUseCase({
        getVideoById: makeGetVideoById(video),
        chapterRepository: makeChapterRepository(chapters)
      })

      const result = await useCase.execute(new ListVideoChaptersDTO({ videoId: video.id }))

      assert.ok(result.every((chapter) => chapter instanceof ReturnChapterDTO))
      assert.deepEqual(
        result.map((chapter) => chapter.id),
        chapters.map((chapter) => chapter.id)
      )
    })

    it("devolve lista vazia se ainda não há capítulos", async () => {
      const useCase = new ListVideoChaptersUseCase({
        getVideoById: makeGetVideoById(video),
        chapterRepository: makeChapterRepository()
      })

      assert.deepEqual(await useCase.execute(new ListVideoChaptersDTO({ videoId: video.id })), [])
    })
  })

  describe("DeleteVideoChaptersUseCase", () => {
    it("remove os capítulos do vídeo", async () => {
      const chapters = [makeChapter(0)]
      const useCase = new DeleteVideoChaptersUseCase({
        getVideoById: makeGetVideoById(video),
        chapterRepository: makeChapterRepository(chapters)
      })

      const result = await useCase.execute(new DeleteVideoChaptersDTO({ videoId: video.id }))

      assert.equal(result, undefined)
      assert.equal(chapters.length, 0)
    })

    it("lança ChaptersNotFoundError se não havia capítulos", async () => {
      const useCase = new DeleteVideoChaptersUseCase({
        getVideoById: makeGetVideoById(video),
        chapterRepository: makeChapterRepository()
      })

      await assert.rejects(useCase.execute(new DeleteVideoChaptersDTO({ videoId: video.id })), ChaptersNotFoundError)
    })
  })
})

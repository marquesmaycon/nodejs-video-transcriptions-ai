import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { CreateVideoTranscriptionUseCase } from "#/modules/transcriptions/application/create-video-transcription.use-case.ts"
import { DeleteVideoTranscriptionUseCase } from "#/modules/transcriptions/application/delete-video-transcription.use-case.ts"
import { CreateVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/create-video-transcription.dto.ts"
import { DeleteVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/delete-video-transcription.dto.ts"
import { GetVideoTranscriptionDTO } from "#/modules/transcriptions/application/dto/get-video-transcription.dto.ts"
import { ReturnTranscriptionDTO } from "#/modules/transcriptions/application/dto/return-transcription.dto.ts"
import {
  TranscriptionAlreadyExistsError,
  TranscriptionNotFoundError
} from "#/modules/transcriptions/application/exceptions.ts"
import { GetVideoTranscriptionUseCase } from "#/modules/transcriptions/application/get-video-transcription.use-case.ts"
import { Transcription } from "#/modules/transcriptions/domain/transcription.ts"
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

function makeRepository(transcriptions: Transcription[] = []): TranscriptionRepository {
  return {
    findByVideoId: async (videoId) => transcriptions.find((transcription) => transcription.videoId === videoId),
    create: async (transcription) => {
      transcriptions.push(transcription)
      return transcription
    },
    update: async (transcription) => transcription,
    deleteByVideoId: async (videoId) => {
      const index = transcriptions.findIndex((transcription) => transcription.videoId === videoId)
      if (index === -1) return false
      transcriptions.splice(index, 1)
      return true
    }
  }
}

const generated = { content: "Olá.", segments: [{ start_seconds: 0, text: "Olá." }] }
const videoTranscriptionService = { generate: async () => generated }

describe("transcriptions use cases", () => {
  describe("CreateVideoTranscriptionUseCase", () => {
    it("gera, salva e devolve a transcrição como ReturnTranscriptionDTO", async () => {
      const transcriptions: Transcription[] = []
      const useCase = new CreateVideoTranscriptionUseCase({
        getVideoById: makeGetVideoById(video),
        transcriptionRepository: makeRepository(transcriptions),
        videoTranscriptionService
      })

      const result = await useCase.execute(new CreateVideoTranscriptionDTO({ videoId: video.id }))

      assert.ok(result instanceof ReturnTranscriptionDTO)
      assert.ok(!(result instanceof Transcription))
      assert.equal(transcriptions.length, 1)
      assert.equal(result.videoId, video.id)
      assert.equal(result.content, "Olá.")
      assert.deepEqual(
        result.segments?.map((segment) => ({ ...segment })),
        [{ startSeconds: 0, text: "Olá." }]
      )
    })

    it("lança TranscriptionAlreadyExistsError sem chamar a IA se já existe transcrição", async () => {
      let calls = 0
      const useCase = new CreateVideoTranscriptionUseCase({
        getVideoById: makeGetVideoById(video),
        transcriptionRepository: makeRepository([Transcription.create({ videoId: video.id, ...generated })]),
        videoTranscriptionService: {
          generate: async () => {
            calls++
            return generated
          }
        }
      })

      await assert.rejects(
        useCase.execute(new CreateVideoTranscriptionDTO({ videoId: video.id })),
        TranscriptionAlreadyExistsError
      )
      assert.equal(calls, 0)
    })

    it("propaga VideoNotFoundError se o vídeo não existe", async () => {
      const useCase = new CreateVideoTranscriptionUseCase({
        getVideoById: makeGetVideoById(),
        transcriptionRepository: makeRepository(),
        videoTranscriptionService
      })

      await assert.rejects(useCase.execute(new CreateVideoTranscriptionDTO({ videoId: "x" })), VideoNotFoundError)
    })
  })

  describe("GetVideoTranscriptionUseCase", () => {
    it("devolve a transcrição como ReturnTranscriptionDTO", async () => {
      const transcription = Transcription.create({ videoId: video.id, ...generated })
      const useCase = new GetVideoTranscriptionUseCase({
        getVideoById: makeGetVideoById(video),
        transcriptionRepository: makeRepository([transcription])
      })

      const result = await useCase.execute(new GetVideoTranscriptionDTO({ videoId: video.id }))

      assert.ok(result instanceof ReturnTranscriptionDTO)
      assert.equal(result.id, transcription.id)
    })

    it("lança TranscriptionNotFoundError se não há transcrição", async () => {
      const useCase = new GetVideoTranscriptionUseCase({
        getVideoById: makeGetVideoById(video),
        transcriptionRepository: makeRepository()
      })

      await assert.rejects(
        useCase.execute(new GetVideoTranscriptionDTO({ videoId: video.id })),
        TranscriptionNotFoundError
      )
    })
  })

  describe("DeleteVideoTranscriptionUseCase", () => {
    it("remove a transcrição do vídeo", async () => {
      const transcriptions = [Transcription.create({ videoId: video.id, ...generated })]
      const useCase = new DeleteVideoTranscriptionUseCase({
        getVideoById: makeGetVideoById(video),
        transcriptionRepository: makeRepository(transcriptions)
      })

      const result = await useCase.execute(new DeleteVideoTranscriptionDTO({ videoId: video.id }))

      assert.equal(result, undefined)
      assert.equal(transcriptions.length, 0)
    })

    it("lança TranscriptionNotFoundError se não havia transcrição", async () => {
      const useCase = new DeleteVideoTranscriptionUseCase({
        getVideoById: makeGetVideoById(video),
        transcriptionRepository: makeRepository()
      })

      await assert.rejects(
        useCase.execute(new DeleteVideoTranscriptionDTO({ videoId: video.id })),
        TranscriptionNotFoundError
      )
    })
  })
})

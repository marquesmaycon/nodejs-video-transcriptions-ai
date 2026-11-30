import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { ChaptersGenerationError } from "#/modules/chapters/infrastructure/ai/errors.ts"
import { TranscriptionGenerationError } from "#/modules/transcriptions/infrastructure/ai/errors.ts"
import { AiGenerationError } from "#/shared/errors/ai-generation-error.ts"

describe("AiGenerationError", () => {
  it("TranscriptionGenerationError carrega nome, código e causa", () => {
    const cause = new Error("quota exceeded")
    const error = new TranscriptionGenerationError("Falha.", { cause })

    assert.ok(error instanceof AiGenerationError)
    assert.equal(error.name, "TranscriptionGenerationError")
    assert.equal(error.code, "TRANSCRIPTION_FAILED")
    assert.equal(error.cause, cause)
  })

  it("ChaptersGenerationError carrega nome e código próprios", () => {
    const error = new ChaptersGenerationError("Falha.")

    assert.ok(error instanceof AiGenerationError)
    assert.equal(error.name, "ChaptersGenerationError")
    assert.equal(error.code, "CHAPTERS_FAILED")
  })
})

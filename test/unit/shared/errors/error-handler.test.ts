import assert from "node:assert/strict"
import { describe, it, mock } from "node:test"

import { DrizzleQueryError } from "drizzle-orm"
import type { FastifyError, FastifyReply, FastifyRequest } from "fastify"
import { DatabaseError } from "pg"

import { ChaptersGenerationError } from "#/modules/chapters/errors.ts"
import { TranscriptionGenerationError } from "#/modules/transcriptions/errors.ts"
import { ConflictError } from "#/shared/errors/conflict-error.ts"
import { errorHandler } from "#/shared/errors/error-handler.ts"
import { NotFoundError } from "#/shared/errors/not-found-error.ts"

function createContext() {
  const log = { error: mock.fn(), warn: mock.fn() }
  const reply = {
    statusCode: 200,
    payload: undefined as unknown,
    code(statusCode: number) {
      this.statusCode = statusCode
      return this
    },
    send(payload: unknown) {
      this.payload = payload
      return this
    }
  }

  const handle = (error: Partial<FastifyError>) =>
    errorHandler(error as FastifyError, { log } as unknown as FastifyRequest, reply as unknown as FastifyReply)

  return { log, reply, handle }
}

function fastifyError(props: Partial<FastifyError>) {
  return Object.assign(new Error(props.message ?? "erro"), props) as FastifyError
}

function databaseQueryError(code: string) {
  const cause = new DatabaseError("pg error", 0, "error")
  cause.code = code
  return new DrizzleQueryError("select 1", [], cause) as unknown as FastifyError
}

describe("errorHandler", () => {
  it("repassa erros 4xx com código e mensagem originais", () => {
    const { reply, handle, log } = createContext()

    handle(fastifyError({ statusCode: 415, code: "FST_ERR_CTP_INVALID_MEDIA_TYPE", message: "Unsupported Media Type" }))

    assert.equal(reply.statusCode, 415)
    assert.deepEqual(reply.payload, {
      error: "FST_ERR_CTP_INVALID_MEDIA_TYPE",
      message: "Unsupported Media Type",
      statusCode: 415
    })
    assert.equal(log.error.mock.callCount(), 0)
  })

  it('usa "ERROR" quando o erro 4xx não tem código', () => {
    const { reply, handle } = createContext()

    handle(fastifyError({ statusCode: 404, code: undefined, message: "Não achei" }))

    assert.deepEqual(reply.payload, { error: "ERROR", message: "Não achei", statusCode: 404 })
  })

  it("responde 500 genérico, sem vazar a mensagem, para erros sem statusCode", () => {
    const { reply, handle, log } = createContext()

    handle(fastifyError({ message: "detalhe interno sensível" }))

    assert.equal(reply.statusCode, 500)
    assert.deepEqual(reply.payload, {
      error: "INTERNAL_SERVER_ERROR",
      message: "Erro interno do servidor.",
      statusCode: 500
    })
    assert.equal(log.error.mock.callCount(), 1)
  })

  it("trata statusCode abaixo de 400 como erro interno", () => {
    const { reply, handle } = createContext()

    handle(fastifyError({ statusCode: 302 }))

    assert.equal(reply.statusCode, 500)
  })

  it("mapeia erros de banco 4xx e registra log de warn", () => {
    const { reply, handle, log } = createContext()

    handle(databaseQueryError("23505"))

    assert.equal(reply.statusCode, 409)
    assert.deepEqual(reply.payload, { error: "CONFLICT", message: "O registro já existe.", statusCode: 409 })
    assert.equal(log.warn.mock.callCount(), 1)
    assert.equal(log.error.mock.callCount(), 0)
  })

  it("mapeia erros de banco 5xx e registra log de error, sem enviar detalhes ao cliente", () => {
    const { reply, handle, log } = createContext()

    handle(databaseQueryError("08006"))

    assert.equal(reply.statusCode, 503)
    assert.deepEqual(reply.payload, {
      error: "SERVICE_UNAVAILABLE",
      message: "Banco de dados indisponível.",
      statusCode: 503
    })
    assert.equal(log.error.mock.callCount(), 1)
    assert.equal(log.warn.mock.callCount(), 0)
  })

  it("mapeia falhas na geração da transcrição para 502 e registra log de error", () => {
    const { reply, handle, log } = createContext()
    const error = new TranscriptionGenerationError("Falha ao gerar a transcrição do vídeo.", {
      cause: new Error("quota exceeded")
    })

    handle(error as unknown as FastifyError)

    assert.equal(reply.statusCode, 502)
    assert.deepEqual(reply.payload, {
      error: "TRANSCRIPTION_FAILED",
      message: "Falha ao gerar a transcrição do vídeo.",
      statusCode: 502
    })
    assert.equal(log.error.mock.callCount(), 1)
  })

  it("mapeia falhas na geração dos capítulos para 502 e registra log de error", () => {
    const { reply, handle, log } = createContext()
    const error = new ChaptersGenerationError("Falha ao gerar os capítulos do vídeo.", {
      cause: new Error("quota exceeded")
    })

    handle(error as unknown as FastifyError)

    assert.equal(reply.statusCode, 502)
    assert.deepEqual(reply.payload, {
      error: "CHAPTERS_FAILED",
      message: "Falha ao gerar os capítulos do vídeo.",
      statusCode: 502
    })
    assert.equal(log.error.mock.callCount(), 1)
  })

  it("mapeia NotFoundError para 404 com a mensagem do erro, sem registrar log", () => {
    const { reply, handle, log } = createContext()

    handle(new NotFoundError("Vídeo não encontrado.") as unknown as FastifyError)

    assert.equal(reply.statusCode, 404)
    assert.deepEqual(reply.payload, { error: "NOT_FOUND", message: "Vídeo não encontrado.", statusCode: 404 })
    assert.equal(log.error.mock.callCount(), 0)
    assert.equal(log.warn.mock.callCount(), 0)
  })

  it("mapeia ConflictError para 409 com a mensagem do erro, sem registrar log", () => {
    const { reply, handle, log } = createContext()

    handle(new ConflictError("Este vídeo já possui capítulos.") as unknown as FastifyError)

    assert.equal(reply.statusCode, 409)
    assert.deepEqual(reply.payload, { error: "CONFLICT", message: "Este vídeo já possui capítulos.", statusCode: 409 })
    assert.equal(log.error.mock.callCount(), 0)
    assert.equal(log.warn.mock.callCount(), 0)
  })
})

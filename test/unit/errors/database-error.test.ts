import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { DrizzleQueryError } from "drizzle-orm"
import { DatabaseError } from "pg"

import { mapDatabaseError } from "../../../src/errors/database-error.ts"

const QUERY = 'select * from "videos"'

function pgError(code: string, extra: Partial<DatabaseError> = {}) {
  const error = new DatabaseError("pg error", 0, "error")
  error.code = code
  Object.assign(error, extra)
  return error
}

function queryError(cause?: Error) {
  return new DrizzleQueryError(QUERY, [], cause)
}

function connectionError(code: string) {
  return Object.assign(new Error(code), { code })
}

describe("mapDatabaseError", () => {
  it("retorna null para erros que não vêm do Drizzle", () => {
    assert.equal(mapDatabaseError(new Error("qualquer")), null)
    assert.equal(mapDatabaseError("string"), null)
    assert.equal(mapDatabaseError(undefined), null)
  })

  const cases: Array<[code: string, error: string, statusCode: number]> = [
    ["23505", "CONFLICT", 409],
    ["23503", "CONFLICT", 409],
    ["23502", "BAD_REQUEST", 400],
    ["23514", "BAD_REQUEST", 400],
    ["22P02", "BAD_REQUEST", 400],
    ["22001", "BAD_REQUEST", 400],
    ["40001", "CONFLICT", 409],
    ["40P01", "CONFLICT", 409],
    ["57014", "GATEWAY_TIMEOUT", 504],
    ["08006", "SERVICE_UNAVAILABLE", 503],
    ["53300", "SERVICE_UNAVAILABLE", 503],
    ["57P01", "SERVICE_UNAVAILABLE", 503],
    ["42P01", "DATABASE_ERROR", 500]
  ]

  for (const [code, error, statusCode] of cases) {
    it(`mapeia o SQLSTATE ${code} para ${statusCode} ${error}`, () => {
      const mapped = mapDatabaseError(queryError(pgError(code)))

      assert.equal(mapped?.error, error)
      assert.equal(mapped?.statusCode, statusCode)
      assert.equal(typeof mapped?.message, "string")
    })
  }

  it("inclui os detalhes do Postgres apenas no campo de log", () => {
    const cause = pgError("23505", {
      constraint: "videos_pkey",
      table: "videos",
      column: "id",
      detail: "Key (id)=(1) already exists."
    })

    assert.deepEqual(mapDatabaseError(queryError(cause)), {
      error: "CONFLICT",
      message: "O registro já existe.",
      statusCode: 409,
      log: {
        query: QUERY,
        pgCode: "23505",
        constraint: "videos_pkey",
        table: "videos",
        column: "id",
        detail: "Key (id)=(1) already exists."
      }
    })
  })

  for (const code of ["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "EAI_AGAIN"]) {
    it(`mapeia o erro de conexão ${code} para 503`, () => {
      assert.deepEqual(mapDatabaseError(queryError(connectionError(code))), {
        error: "SERVICE_UNAVAILABLE",
        message: "Banco de dados indisponível.",
        statusCode: 503,
        log: { query: QUERY, errno: code }
      })
    })
  }

  it("mapeia causas desconhecidas para 500", () => {
    const expected = {
      error: "DATABASE_ERROR",
      message: "Erro ao acessar o banco de dados.",
      statusCode: 500,
      log: { query: QUERY }
    }

    assert.deepEqual(mapDatabaseError(queryError(new Error("outro"))), expected)
    assert.deepEqual(mapDatabaseError(queryError()), expected)
  })
})

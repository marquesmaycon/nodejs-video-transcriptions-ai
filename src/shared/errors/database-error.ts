import { DrizzleQueryError } from "drizzle-orm"
import { DatabaseError } from "pg"

import type { ErrorResponse } from "#/shared/http/error.schema.ts"

type MappedDatabaseError = ErrorResponse & {
  // Detalhes extras do Postgres, usados só no log (nunca enviados ao cliente)
  log: Record<string, unknown>
}

// Erros de rede do driver quando o banco está inacessível
const CONNECTION_ERROR_CODES = new Set(["ECONNREFUSED", "ECONNRESET", "ETIMEDOUT", "ENOTFOUND", "EAI_AGAIN"])

const databaseUnavailableResponse: ErrorResponse = {
  error: "SERVICE_UNAVAILABLE",
  message: "Banco de dados indisponível.",
  statusCode: 503
}

// Fallback para qualquer falha de banco sem mapeamento específico
const databaseErrorResponse: ErrorResponse = {
  error: "DATABASE_ERROR",
  message: "Erro ao acessar o banco de dados.",
  statusCode: 500
}

// SQLSTATE do Postgres: https://www.postgresql.org/docs/current/errcodes-appendix.html
function mapPostgresError(cause: DatabaseError): ErrorResponse {
  const code = cause.code ?? ""

  switch (code) {
    case "23505":
      return { error: "CONFLICT", message: "O registro já existe.", statusCode: 409 }
    case "23503":
      return {
        error: "CONFLICT",
        message: "O registro referencia ou é referenciado por outro registro.",
        statusCode: 409
      }
    case "23502":
      return { error: "BAD_REQUEST", message: "Um campo obrigatório não foi informado.", statusCode: 400 }
    case "23514":
      return { error: "BAD_REQUEST", message: "Os dados violam uma regra de validação do banco.", statusCode: 400 }
    case "22P02":
      return { error: "BAD_REQUEST", message: "Formato de dado inválido.", statusCode: 400 }
    case "22001":
      return { error: "BAD_REQUEST", message: "Um dos valores excede o tamanho permitido.", statusCode: 400 }
    case "40001":
    case "40P01":
      return { error: "CONFLICT", message: "Conflito de concorrência. Tente novamente.", statusCode: 409 }
    case "57014":
      return { error: "GATEWAY_TIMEOUT", message: "A consulta ao banco excedeu o tempo limite.", statusCode: 504 }
  }

  // Classes 08 (conexão), 53 (recursos insuficientes) e 57P (servidor desligando)
  if (code.startsWith("08") || code.startsWith("53") || code.startsWith("57P")) {
    return databaseUnavailableResponse
  }

  return databaseErrorResponse
}

export function mapDatabaseError(error: unknown): MappedDatabaseError | null {
  if (!(error instanceof DrizzleQueryError)) return null

  const { cause } = error

  if (cause instanceof DatabaseError) {
    return {
      ...mapPostgresError(cause),
      log: {
        query: error.query,
        pgCode: cause.code,
        constraint: cause.constraint,
        table: cause.table,
        column: cause.column,
        detail: cause.detail
      }
    }
  }

  const causeCode = (cause as NodeJS.ErrnoException | undefined)?.code
  if (causeCode && CONNECTION_ERROR_CODES.has(causeCode)) {
    return { ...databaseUnavailableResponse, log: { query: error.query, errno: causeCode } }
  }

  return { ...databaseErrorResponse, log: { query: error.query } }
}

import type { FastifySchema } from "fastify"
import { z } from "zod"

import {
  refreshTokenBodySchema,
  signInBodySchema,
  signUpBodySchema,
  signUpResponseSchema,
  tokensResponseSchema
} from "#/modules/user/interfaces/http/schemas/schemas.ts"
import { badRequestResponseSchema, errorResponseSchema } from "#/shared/http/error.schema.ts"

export const signUpSchema = {
  tags: ["Auth"],
  operationId: "signUp",
  summary: "Cadastra uma conta",
  description: "Cria uma nova conta na plataforma. A senha e a confirmação precisam coincidir.",
  body: signUpBodySchema,
  response: {
    201: signUpResponseSchema.describe("Conta cadastrada."),
    400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
    409: errorResponseSchema.describe("E-mail já cadastrado."),
    500: errorResponseSchema.describe("Erro interno do servidor.")
  }
} satisfies FastifySchema

export const signInSchema = {
  tags: ["Auth"],
  operationId: "signIn",
  summary: "Autentica uma conta",
  description:
    "Verifica o e-mail e a senha informados contra a conta cadastrada e abre uma sessão: retorna um token de acesso (JWT) e um refresh token.",
  body: signInBodySchema,
  response: {
    200: tokensResponseSchema.describe("Credenciais válidas; retorna os tokens da sessão."),
    400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
    403: errorResponseSchema.describe("E-mail ou senha inválidos."),
    500: errorResponseSchema.describe("Erro interno do servidor.")
  }
} satisfies FastifySchema

export const refreshSessionSchema = {
  tags: ["Auth"],
  operationId: "refreshSession",
  summary: "Renova a sessão",
  description:
    "Troca um refresh token válido por um novo par de tokens, sem reenviar as credenciais. O refresh token é de uso único: o enviado é revogado. Reenviar um refresh token já usado encerra todas as sessões da conta.",
  body: refreshTokenBodySchema,
  response: {
    200: tokensResponseSchema.describe("Sessão renovada; retorna os novos tokens."),
    400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
    401: errorResponseSchema.describe("Refresh token inválido, expirado ou revogado."),
    500: errorResponseSchema.describe("Erro interno do servidor.")
  }
} satisfies FastifySchema

export const signOutSchema = {
  tags: ["Auth"],
  operationId: "signOut",
  summary: "Encerra a sessão",
  description:
    "Revoga o refresh token informado. É idempotente: um token desconhecido ou já revogado também retorna 204. O token de acesso já emitido vale até expirar.",
  body: refreshTokenBodySchema,
  response: {
    204: z.null().describe("Sessão encerrada."),
    400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
    500: errorResponseSchema.describe("Erro interno do servidor.")
  }
} satisfies FastifySchema

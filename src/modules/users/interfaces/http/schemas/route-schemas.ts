import type { FastifySchema } from "fastify"
import { z } from "zod"

import {
  refreshTokenBodySchema,
  signInBodySchema,
  signUpBodySchema,
  signUpResponseSchema,
  tokensResponseSchema
} from "#/modules/users/interfaces/http/schemas/schemas.ts"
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
    "Verifica o e-mail e a senha informados contra a conta cadastrada e abre uma sessão: retorna um token de acesso (JWT) e um refresh token. Cada conta tem uma única sessão ativa: um novo sign-in encerra a anterior, invalidando os tokens já emitidos.",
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
    "Troca o refresh token da sessão por um novo par de tokens, sem reenviar as credenciais. Rotação: o refresh token enviado e o token de acesso anterior deixam de valer.",
  body: refreshTokenBodySchema,
  response: {
    200: tokensResponseSchema.describe("Sessão renovada; retorna os novos tokens."),
    400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
    401: errorResponseSchema.describe("Refresh token inválido, expirado ou já usado."),
    500: errorResponseSchema.describe("Erro interno do servidor.")
  }
} satisfies FastifySchema

export const signOutSchema = {
  tags: ["Auth"],
  operationId: "signOut",
  summary: "Encerra a sessão",
  description:
    "Encerra a sessão dona do refresh token informado: ele e o token de acesso atual deixam de valer. É idempotente: um token desconhecido ou de sessão já encerrada também retorna 204.",
  body: refreshTokenBodySchema,
  response: {
    204: z.null().describe("Sessão encerrada."),
    400: badRequestResponseSchema.describe("Dados da requisição inválidos."),
    500: errorResponseSchema.describe("Erro interno do servidor.")
  }
} satisfies FastifySchema

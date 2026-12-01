import type { FastifySchema } from "fastify"

import { signUpBodySchema, signUpResponseSchema } from "#/modules/user/interfaces/http/schemas/schemas.ts"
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

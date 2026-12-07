import { z } from "zod"

import { USER_ROLES } from "#/modules/users/domain/role.ts"
import { timestampsShape } from "#/shared/http/common.schema.ts"

export const signUpBodySchema = z
  .object({
    firstName: z.string().describe("Primeiro nome.").meta({ example: "Maria" }),
    lastName: z.string().describe("Sobrenome.").meta({ example: "Silva" }),
    email: z.string().describe("E-mail da conta.").meta({ example: "maria.silva@example.com" }),
    password: z.string().describe("Senha da conta.").meta({ example: "s3nh4-f0rt3" }),
    confirmPassword: z.string().describe("Repetição da senha.").meta({ example: "s3nh4-f0rt3" })
  })
  .refine(({ password, confirmPassword }) => password === confirmPassword, {
    path: ["confirmPassword"],
    error: "As senhas não coincidem."
  })
  .meta({ id: "SignUpBody" })

export const signUpResponseSchema = z
  .object({
    message: z.string().describe("Mensagem de confirmação.").meta({ example: "Usuário cadastrado com sucesso." })
  })
  .meta({ id: "SignUpResponse" })

export const signInBodySchema = z
  .object({
    email: z.string().describe("E-mail da conta.").meta({ example: "maria.silva@example.com" }),
    password: z.string().describe("Senha da conta.").meta({ example: "s3nh4-f0rt3" })
  })
  .meta({ id: "SignInBody" })

const refreshTokenField = z
  .string()
  .describe("Refresh token opaco, de uso único, para renovar a sessão em `POST /api/v2/auth/refresh`.")
  .meta({ example: "q8dJ0r3x1m4m2Wl7vYk9zT6pNcB5sHfGaE1uLwQoR2I" })

/** Par de tokens devolvido pelo sign-in e pela renovação da sessão. */
export const tokensResponseSchema = z
  .object({
    access_token: z
      .string()
      .describe("JWT de acesso, de curta duração, do usuário autenticado (id do usuário no claim `sub`).")
      .meta({ example: "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOiJVczNyX3FXM2VSN3RZLXVJMXhBYkMifQ.signature" }),
    refresh_token: refreshTokenField
  })
  .meta({ id: "TokensResponse" })

export const refreshTokenBodySchema = z.object({ refresh_token: refreshTokenField }).meta({ id: "RefreshTokenBody" })

/** Usuário exposto pela API (nunca inclui o hash da senha). */
export const userSchema = z
  .object({
    id: z.string().describe("Identificador único do usuário.").meta({ example: "Us3r_qW3eR7tY-uI1xAbC" }),
    first_name: z.string().describe("Primeiro nome.").meta({ example: "Maria" }),
    last_name: z.string().describe("Sobrenome.").meta({ example: "Silva" }),
    email: z.string().describe("E-mail da conta.").meta({ example: "maria.silva@example.com" }),
    active: z.boolean().describe("Se a conta está ativa.").meta({ example: true }),
    role: z
      .enum(USER_ROLES)
      .describe("Papel da conta: `USER` só consulta; `ADMIN` também cria, altera e remove.")
      .meta({ example: "USER" }),
    ...timestampsShape
  })
  .meta({ id: "User" })

export type SignUpBody = z.infer<typeof signUpBodySchema>
export type SignInBody = z.infer<typeof signInBodySchema>
export type TokensResponse = z.infer<typeof tokensResponseSchema>
export type RefreshTokenBody = z.infer<typeof refreshTokenBodySchema>
export type UserResponse = z.infer<typeof userSchema>

import type { InjectOptions, LightMyRequestResponse } from "fastify"

import type { TestApp } from "./app.ts"
import { insertUser } from "./database.ts"
import { generateJwt } from "#/modules/user/infrastructure/auth/token-generator.jwt.ts"

/** Header `Authorization` com o token de acesso informado. */
export function bearer(accessToken: string) {
  return { authorization: `Bearer ${accessToken}` }
}

/** Insere um usuário e emite um token de acesso válido para ele, como o sign-in faria. */
export async function createAuthenticatedUser(values: Parameters<typeof insertUser>[0] = {}) {
  const user = await insertUser(values)
  return { user, accessToken: generateJwt({ userId: user.id }) }
}

export type AuthenticatedInject = (options: InjectOptions) => Promise<LightMyRequestResponse>

/**
 * `app.inject` que envia o token de um usuário recém-criado em toda requisição.
 * Chamar depois do `resetDatabase`, que apaga os usuários.
 */
export async function authenticatedInject(app: TestApp): Promise<AuthenticatedInject> {
  const { accessToken } = await createAuthenticatedUser()
  return (options) => app.inject({ ...options, headers: { ...bearer(accessToken), ...options.headers } })
}

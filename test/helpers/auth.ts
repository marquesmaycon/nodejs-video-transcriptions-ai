import type { InjectOptions, LightMyRequestResponse } from "fastify"

import type { TestApp } from "./app.ts"
import { insertUser } from "./database.ts"
import { Session } from "#/modules/user/domain/session.ts"
import { generateJwt } from "#/modules/user/infrastructure/auth/token-generator.jwt.ts"
import { DrizzleSessionRepository } from "#/modules/user/infrastructure/storage/session.repository.drizzle.ts"
import { db } from "#/shared/database/client.ts"

/** Header `Authorization` com o token de acesso informado. */
export function bearer(accessToken: string) {
  return { authorization: `Bearer ${accessToken}` }
}

/** Abre uma sessão para o usuário e emite os tokens dela, como o sign-in faria. */
export async function startSession(userId: string) {
  const { session, refreshToken } = Session.start({ userId, expiresInDays: 7 })
  await new DrizzleSessionRepository(db).save(session)
  return { session, refreshToken, accessToken: generateJwt({ userId, jti: session.jti }) }
}

/** Insere um usuário com uma sessão ativa e devolve o token de acesso dela. */
export async function createAuthenticatedUser(values: Parameters<typeof insertUser>[0] = {}) {
  const user = await insertUser(values)
  const { accessToken } = await startSession(user.id)
  return { user, accessToken }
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

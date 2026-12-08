/// <reference path="../../../../../types/fastify.d.ts" />

import type { FastifyReply, FastifyRequest } from "fastify"

import type { AuthenticateUseCase } from "#/modules/users/application/authenticate.use-case.ts"
import { AuthenticateDTO } from "#/modules/users/application/dto/authenticate.dto.ts"
import { InvalidAccessTokenError } from "#/modules/users/application/exceptions.ts"
import { unauthorizedResponse } from "#/shared/errors/error-responses.ts"

/** Extrai o token do header `Authorization: Bearer <token>`; `null` se ausente ou em outro formato. */
function extractBearerToken(request: FastifyRequest): string | null {
  const [scheme, token, ...rest] = (request.headers.authorization ?? "").trim().split(/\s+/)
  if (scheme?.toLowerCase() !== "bearer" || !token || rest.length > 0) return null
  return token
}

/**
 * Hook `onRequest` das rotas privadas: valida o token de acesso e injeta o usuário
 * autenticado em `request.user`. Sem token válido, encerra a requisição com 401.
 */
export class AuthenticateHook {
  private readonly useCase: AuthenticateUseCase

  constructor(useCase: AuthenticateUseCase) {
    this.useCase = useCase
  }

  handle = async (request: FastifyRequest, reply: FastifyReply) => {
    const accessToken = extractBearerToken(request)
    if (!accessToken) return this.unauthorized(reply)

    try {
      request.user = await this.useCase.execute(new AuthenticateDTO({ accessToken }))
    } catch (error) {
      if (error instanceof InvalidAccessTokenError) return this.unauthorized(reply)
      throw error
    }
  }

  private unauthorized(reply: FastifyReply) {
    return reply.code(401).header("WWW-Authenticate", "Bearer").send(unauthorizedResponse)
  }
}

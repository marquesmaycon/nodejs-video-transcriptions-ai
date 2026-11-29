import type { FastifyReply, FastifyRequest } from "fastify"

import type { User } from "#/shared/auth/user.table.ts"
import { unauthorizedResponse } from "#/shared/errors/error-responses.ts"

const mockUser: User = {
  id: "usr_mock_0001",
  name: "Usuário Mock",
  email: "mock.user@example.com"
}

/**
 * Resolve o usuário da requisição.
 * Por enquanto não há mecanismo de autenticação: sempre retorna um usuário mockado.
 * Substituir aqui pela validação real (ex.: JWT, API key) quando for implementada.
 */
async function resolveUser(_request: FastifyRequest): Promise<User | null> {
  return mockUser
}

export async function authenticate(request: FastifyRequest, reply: FastifyReply) {
  const user = await resolveUser(request)

  if (!user) {
    return reply.code(401).send(unauthorizedResponse)
  }

  request.user = user
}

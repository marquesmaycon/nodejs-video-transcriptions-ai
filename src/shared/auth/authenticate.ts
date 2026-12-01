import type { FastifyReply, FastifyRequest } from "fastify"

import type { User } from "#/modules/user/infrastructure/storage/tables.ts"
import { unauthorizedResponse } from "#/shared/errors/error-responses.ts"

const mockUser: User = {
  id: "usr_mock_0001",
  first_name: "Usuário",
  last_name: "Mock",
  email: "mock.user@example.com",
  active: true,
  created_at: new Date("2026-01-01T00:00:00.000Z"),
  updated_at: new Date("2026-01-01T00:00:00.000Z")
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

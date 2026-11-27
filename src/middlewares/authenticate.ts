import type { FastifyReply, FastifyRequest } from "fastify"

import type { User } from "../db/schema.ts"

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
    return reply.code(401).send({
      error: "UNAUTHORIZED",
      message: "Acesso não autorizado.",
      statusCode: 401
    })
  }

  request.user = user
}

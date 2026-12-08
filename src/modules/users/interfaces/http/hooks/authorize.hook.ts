/// <reference path="../../../../../types/fastify.d.ts" />

import type { FastifyReply, FastifyRequest } from "fastify"

import { type Permission, roleHasPermission } from "#/modules/users/domain/role.ts"
import { forbiddenResponse } from "#/shared/errors/error-responses.ts"

/** Métodos HTTP que só consultam; qualquer outro altera estado e exige `write` (falha fechada para métodos novos). */
const READ_METHODS = new Set(["GET", "HEAD", "OPTIONS"])

export const FORBIDDEN_MESSAGE = "Seu papel não permite esta operação."

/** Permissão que uma requisição exige, derivada do método HTTP. */
export function requiredPermission(method: string): Permission {
  return READ_METHODS.has(method.toUpperCase()) ? "read" : "write"
}

/**
 * Hook `onRequest` das rotas privadas, registrado depois do `AuthenticateHook` (que preenche
 * `request.user`): confere se o papel do usuário concede a permissão que o método exige.
 * Sem a permissão, encerra a requisição com 403 antes da validação e do handler.
 */
export async function authorizeHook(request: FastifyRequest, reply: FastifyReply) {
  if (roleHasPermission(request.user.role, requiredPermission(request.method))) return
  return reply.code(403).send(forbiddenResponse(FORBIDDEN_MESSAGE))
}

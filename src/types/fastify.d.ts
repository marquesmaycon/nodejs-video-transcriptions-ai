import type { ReturnUserDTO } from "#/modules/users/application/dto/return-user.dto.ts"

declare module "fastify" {
  interface FastifyRequest {
    /** Usuário autenticado, injetado pelo hook `AuthenticateHook` nas rotas privadas. */
    user: ReturnUserDTO
  }
}

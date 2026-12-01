import type { User } from "#/modules/user/infrastructure/storage/tables.ts"

declare module "fastify" {
  interface FastifyRequest {
    /** Usuário autenticado, injetado pelo middleware `authenticate`. */
    user: User
  }
}

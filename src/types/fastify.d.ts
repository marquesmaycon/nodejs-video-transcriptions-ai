import type { User } from "#/shared/auth/user.table.ts"

declare module "fastify" {
  interface FastifyRequest {
    /** Usuário autenticado, injetado pelo middleware `authenticate`. */
    user: User
  }
}

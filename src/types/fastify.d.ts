import type { User } from "../db/schema.ts"

declare module "fastify" {
  interface FastifyRequest {
    /** Usuário autenticado, injetado pelo middleware `authenticate`. */
    user: User
  }
}

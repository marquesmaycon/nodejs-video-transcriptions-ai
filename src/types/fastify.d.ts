import type { User } from "../models/user.ts"

declare module "fastify" {
  interface FastifyRequest {
    /** Usuário autenticado, injetado pelo middleware `authenticate`. */
    user: User
  }
}

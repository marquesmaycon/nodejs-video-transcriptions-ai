import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import type { SignUpHandler } from "#/modules/user/interfaces/http/handlers/sign-up.handler.ts"
import { signUpSchema } from "#/modules/user/interfaces/http/schemas/route-schemas.ts"

export type AuthRoutesOptions = {
  handlers: {
    signUp: SignUpHandler
  }
}

/** Rotas públicas de autenticação (não passam pelo hook `authenticate`). */
export const authRoutes: FastifyPluginAsyncZod<AuthRoutesOptions> = async (app, { handlers }) => {
  app.post("/auth/sign-up", { schema: signUpSchema }, handlers.signUp.handle)
}

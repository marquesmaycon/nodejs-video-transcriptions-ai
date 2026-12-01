import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import type { SignInHandler } from "#/modules/user/interfaces/http/handlers/sign-in.handler.ts"
import type { SignUpHandler } from "#/modules/user/interfaces/http/handlers/sign-up.handler.ts"
import { signInSchema, signUpSchema } from "#/modules/user/interfaces/http/schemas/route-schemas.ts"

export type AuthRoutesOptions = {
  handlers: {
    signUp: SignUpHandler
    signIn: SignInHandler
  }
}

/** Rotas públicas de autenticação (não passam pelo hook `authenticate`). */
export const authRoutes: FastifyPluginAsyncZod<AuthRoutesOptions> = async (app, { handlers }) => {
  app.post("/auth/sign-up", { schema: signUpSchema }, handlers.signUp.handle)
  app.post("/auth/sign-in", { schema: signInSchema }, handlers.signIn.handle)
}

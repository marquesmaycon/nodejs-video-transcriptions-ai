import type { FastifyPluginAsyncZod } from "fastify-type-provider-zod"

import type { RefreshSessionHandler } from "#/modules/users/interfaces/http/handlers/refresh-session.handler.ts"
import type { SignInHandler } from "#/modules/users/interfaces/http/handlers/sign-in.handler.ts"
import type { SignOutHandler } from "#/modules/users/interfaces/http/handlers/sign-out.handler.ts"
import type { SignUpHandler } from "#/modules/users/interfaces/http/handlers/sign-up.handler.ts"
import {
  refreshSessionSchema,
  signInSchema,
  signOutSchema,
  signUpSchema
} from "#/modules/users/interfaces/http/schemas/route-schemas.ts"

export type AuthRoutesOptions = {
  handlers: {
    signUp: SignUpHandler
    signIn: SignInHandler
    refreshSession: RefreshSessionHandler
    signOut: SignOutHandler
  }
}

/**
 * Rotas públicas de autenticação (não passam pelo `AuthenticateHook`): o refresh e o sign-out
 * se autenticam pelo próprio refresh token, já que o token de acesso pode ter expirado.
 */
export const authRoutes: FastifyPluginAsyncZod<AuthRoutesOptions> = async (app, { handlers }) => {
  app.post("/auth/sign-up", { schema: signUpSchema }, handlers.signUp.handle)
  app.post("/auth/sign-in", { schema: signInSchema }, handlers.signIn.handle)
  app.post("/auth/refresh", { schema: refreshSessionSchema }, handlers.refreshSession.handle)
  app.post("/auth/sign-out", { schema: signOutSchema }, handlers.signOut.handle)
}

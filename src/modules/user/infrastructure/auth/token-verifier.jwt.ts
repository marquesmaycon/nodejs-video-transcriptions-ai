import jwt from "jsonwebtoken"

import { env } from "#/env.ts"
import type { TokenVerifier } from "#/modules/user/application/ports/token-verifier.ts"

/** Verifica um JWT assinado por `generateJwt` (HS256) e extrai o id do usuário do claim `sub`. */
export const verifyJwt: TokenVerifier = (token) => {
  try {
    // `algorithms` fixo: impede que o token escolha o algoritmo (ex.: `none`)
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] })
    if (typeof payload === "string" || !payload.sub) return null
    return { userId: payload.sub }
  } catch {
    // Assinatura inválida, token expirado ou malformado
    return null
  }
}

import jwt from "jsonwebtoken"

import { env } from "#/env.ts"
import type { TokenVerifier } from "#/modules/users/application/ports/token-verifier.ts"

/** Verifica um JWT assinado por `generateJwt` (HS256) e extrai o usuário (`sub`) e o id do token (`jti`). */
export const verifyJwt: TokenVerifier = (token) => {
  try {
    // `algorithms` fixo: impede que o token escolha o algoritmo (ex.: `none`)
    const payload = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] })
    // Sem `jti` não há como ligar o token a uma sessão
    if (typeof payload === "string" || !payload.sub || !payload.jti) return null
    return { userId: payload.sub, jti: payload.jti }
  } catch {
    // Assinatura inválida, token expirado ou malformado
    return null
  }
}

import jwt, { type SignOptions } from "jsonwebtoken"

import { env } from "#/env.ts"
import type { TokenGenerator } from "#/modules/users/application/ports/token-generator.ts"

/** Assina um JWT (HS256) com o id do usuário no claim `sub` e o id da sessão atual no claim `jti`. */
export const generateJwt: TokenGenerator = ({ userId, jti }) =>
  jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    jwtid: jti,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"]
  })

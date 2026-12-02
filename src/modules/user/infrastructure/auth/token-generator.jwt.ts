import jwt, { type SignOptions } from "jsonwebtoken"

import { env } from "#/env.ts"
import type { TokenGenerator } from "#/modules/user/application/ports/token-generator.ts"

/** Assina um JWT (HS256) com o id do usuário no claim `sub`. */
export const generateJwt: TokenGenerator = ({ userId }) =>
  jwt.sign({}, env.JWT_SECRET, {
    subject: userId,
    expiresIn: env.JWT_EXPIRES_IN as SignOptions["expiresIn"]
  })

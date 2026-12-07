import type { TokenPayload } from "#/modules/users/application/ports/token-generator.ts"

/** Valida a assinatura e a validade de um token de acesso; devolve o payload ou `null` se for inválido. */
export type TokenVerifier = (token: string) => TokenPayload | null

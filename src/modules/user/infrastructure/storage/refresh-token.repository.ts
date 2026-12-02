import type { RefreshToken } from "#/modules/user/domain/refresh-token.ts"

export interface RefreshTokenRepository {
  create(refreshToken: RefreshToken): Promise<void>
  findByHash(tokenHash: string): Promise<RefreshToken | null>
  /**
   * Revoga o token se ele ainda estiver ativo, de forma atômica.
   * Devolve `false` se ele já estava revogado (ex.: duas renovações concorrentes com o mesmo token).
   */
  revoke(id: string): Promise<boolean>
  /** Revoga todos os tokens ainda ativos do usuário (encerra todas as sessões dele). */
  revokeAllByUserId(userId: string): Promise<void>
}

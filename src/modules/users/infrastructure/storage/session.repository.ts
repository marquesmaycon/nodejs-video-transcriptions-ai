import type { Session } from "#/modules/users/domain/session.ts"

export interface SessionRepository {
  /** Grava a sessão do usuário, substituindo a anterior se houver (sessão única por usuário). */
  save(session: Session): Promise<void>
  findByUserId(userId: string): Promise<Session | null>
  findByRefreshTokenHash(refreshTokenHash: string): Promise<Session | null>
  /**
   * Troca a sessão pela versão renovada, desde que ela ainda tenha o refresh token `previousRefreshTokenHash`.
   * Devolve `false` se ele já foi trocado (ex.: duas renovações concorrentes com o mesmo refresh token).
   */
  rotate(session: Session, previousRefreshTokenHash: string): Promise<boolean>
  /** Encerra a sessão dona do refresh token, se existir. */
  deleteByRefreshTokenHash(refreshTokenHash: string): Promise<void>
}

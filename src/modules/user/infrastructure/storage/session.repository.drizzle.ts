import { and, eq } from "drizzle-orm"

import { Session } from "#/modules/user/domain/session.ts"
import type { SessionRepository } from "#/modules/user/infrastructure/storage/session.repository.ts"
import { type SessionRow, sessions } from "#/modules/user/infrastructure/storage/tables.ts"
import type { Database } from "#/shared/database/client.ts"

function toEntity(row: SessionRow): Session {
  return new Session({
    userId: row.user_id,
    jti: row.jti,
    refreshTokenHash: row.refresh_token_hash,
    expiresAt: row.expires_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  })
}

/** Colunas que mudam quando a sessão é substituída ou renovada. */
function tokenColumns(session: Session) {
  return {
    jti: session.jti,
    refresh_token_hash: session.refreshTokenHash,
    expires_at: session.expiresAt,
    created_at: session.createdAt,
    updated_at: session.updatedAt
  }
}

export class DrizzleSessionRepository implements SessionRepository {
  private readonly db: Database

  constructor(db: Database) {
    this.db = db
  }

  async save(session: Session): Promise<void> {
    // Upsert pela PK `user_id`: a tabela tem no máximo uma linha por usuário e não cresce a cada sign-in
    await this.db
      .insert(sessions)
      .values({ user_id: session.userId, ...tokenColumns(session) })
      .onConflictDoUpdate({ target: sessions.user_id, set: tokenColumns(session) })
  }

  async findByUserId(userId: string): Promise<Session | null> {
    const [row] = await this.db.select().from(sessions).where(eq(sessions.user_id, userId)).limit(1)
    return row ? toEntity(row) : null
  }

  async findByRefreshTokenHash(refreshTokenHash: string): Promise<Session | null> {
    const [row] = await this.db
      .select()
      .from(sessions)
      .where(eq(sessions.refresh_token_hash, refreshTokenHash))
      .limit(1)
    return row ? toEntity(row) : null
  }

  async rotate(session: Session, previousRefreshTokenHash: string): Promise<boolean> {
    // O hash anterior no WHERE: só uma de duas renovações concorrentes encontra a linha
    const rows = await this.db
      .update(sessions)
      .set(tokenColumns(session))
      .where(and(eq(sessions.user_id, session.userId), eq(sessions.refresh_token_hash, previousRefreshTokenHash)))
      .returning({ userId: sessions.user_id })
    return rows.length > 0
  }

  async deleteByRefreshTokenHash(refreshTokenHash: string): Promise<void> {
    await this.db.delete(sessions).where(eq(sessions.refresh_token_hash, refreshTokenHash))
  }
}

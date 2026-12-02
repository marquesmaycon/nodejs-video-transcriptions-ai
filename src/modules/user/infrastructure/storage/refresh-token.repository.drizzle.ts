import { and, eq, isNull } from "drizzle-orm"

import { RefreshToken } from "#/modules/user/domain/refresh-token.ts"
import type { RefreshTokenRepository } from "#/modules/user/infrastructure/storage/refresh-token.repository.ts"
import { type RefreshTokenRow, refreshTokens } from "#/modules/user/infrastructure/storage/tables.ts"
import type { Database } from "#/shared/database/client.ts"

function toEntity(row: RefreshTokenRow): RefreshToken {
  return new RefreshToken({
    id: row.id,
    userId: row.user_id,
    tokenHash: row.token_hash,
    expiresAt: row.expires_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  })
}

export class DrizzleRefreshTokenRepository implements RefreshTokenRepository {
  private readonly db: Database

  constructor(db: Database) {
    this.db = db
  }

  async create(refreshToken: RefreshToken): Promise<void> {
    await this.db.insert(refreshTokens).values({
      id: refreshToken.id,
      user_id: refreshToken.userId,
      token_hash: refreshToken.tokenHash,
      expires_at: refreshToken.expiresAt,
      revoked_at: refreshToken.revokedAt,
      created_at: refreshToken.createdAt,
      updated_at: refreshToken.updatedAt
    })
  }

  async findByHash(tokenHash: string): Promise<RefreshToken | null> {
    const [row] = await this.db.select().from(refreshTokens).where(eq(refreshTokens.token_hash, tokenHash)).limit(1)
    return row ? toEntity(row) : null
  }

  async revoke(id: string): Promise<boolean> {
    // `revoked_at IS NULL` no WHERE: só uma de duas requisições concorrentes consegue revogar
    const rows = await this.db
      .update(refreshTokens)
      .set({ revoked_at: new Date() })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.revoked_at)))
      .returning({ id: refreshTokens.id })
    return rows.length > 0
  }

  async revokeAllByUserId(userId: string): Promise<void> {
    await this.db
      .update(refreshTokens)
      .set({ revoked_at: new Date() })
      .where(and(eq(refreshTokens.user_id, userId), isNull(refreshTokens.revoked_at)))
  }
}

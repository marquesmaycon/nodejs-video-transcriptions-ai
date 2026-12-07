import { createHash, randomBytes } from "node:crypto"

import { nanoid } from "nanoid"

const DAY_IN_MS = 24 * 60 * 60 * 1000

export type SessionProps = {
  userId: string
  jti: string
  refreshTokenHash: string
  expiresAt: Date
  createdAt: Date
  updatedAt: Date
}

/** Sessão recém-emitida e os segredos que só o cliente recebe. */
export type IssuedSession = {
  session: Session
  /** Refresh token em texto puro; só o hash dele fica na sessão. */
  refreshToken: string
}

/**
 * Sessão ativa de um usuário (no máximo uma por usuário). Liga os dois tokens entregues ao cliente:
 * - o `jti` vai no claim de mesmo nome do JWT de acesso; só o token com o `jti` atual é aceito;
 * - o refresh token é opaco e aleatório; só o hash SHA-256 dele é guardado.
 * Cada renovação troca os dois, invalidando na hora o par anterior.
 */
export class Session {
  readonly userId: string
  readonly jti: string
  readonly refreshTokenHash: string
  readonly expiresAt: Date
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: SessionProps) {
    this.userId = props.userId
    this.jti = props.jti
    this.refreshTokenHash = props.refreshTokenHash
    this.expiresAt = props.expiresAt
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  /** Abre uma sessão nova para o usuário, válida por `expiresInDays` dias sem renovação. */
  static start({ userId, expiresInDays }: { userId: string; expiresInDays: number }): IssuedSession {
    const now = new Date()
    return Session.withNewTokens({ userId, createdAt: now, now, expiresInDays })
  }

  /** Hash usado para encontrar a sessão a partir do refresh token enviado pelo cliente. */
  static hashRefreshToken(refreshToken: string): string {
    return createHash("sha256").update(refreshToken).digest("hex")
  }

  /** Renova a sessão: novo `jti`, novo refresh token e validade contada a partir de agora. */
  rotate(expiresInDays: number): IssuedSession {
    return Session.withNewTokens({ userId: this.userId, createdAt: this.createdAt, now: new Date(), expiresInDays })
  }

  isExpired(now = new Date()): boolean {
    return this.expiresAt.getTime() <= now.getTime()
  }

  /** Se o token de acesso com este `jti` pertence à sessão atual (e não a uma anterior). */
  isCurrentAccessToken(jti: string): boolean {
    return this.jti === jti
  }

  private static withNewTokens({
    userId,
    createdAt,
    now,
    expiresInDays
  }: {
    userId: string
    createdAt: Date
    now: Date
    expiresInDays: number
  }): IssuedSession {
    // 256 bits de entropia: o hash sem salt é seguro porque o token não é adivinhável
    const refreshToken = randomBytes(32).toString("base64url")

    const session = new Session({
      userId,
      jti: nanoid(),
      refreshTokenHash: Session.hashRefreshToken(refreshToken),
      expiresAt: new Date(now.getTime() + expiresInDays * DAY_IN_MS),
      createdAt,
      updatedAt: now
    })

    return { session, refreshToken }
  }
}

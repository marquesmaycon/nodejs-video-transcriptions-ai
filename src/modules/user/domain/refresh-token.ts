import { createHash, randomBytes } from "node:crypto"

import { nanoid } from "nanoid"

const DAY_IN_MS = 24 * 60 * 60 * 1000

export type RefreshTokenProps = {
  id: string
  userId: string
  tokenHash: string
  expiresAt: Date
  revokedAt: Date | null
  createdAt: Date
  updatedAt: Date
}

export type IssueRefreshTokenProps = {
  userId: string
  expiresInDays: number
}

/**
 * Sessão de longa duração de um usuário. O valor entregue ao cliente é opaco e aleatório;
 * só o hash SHA-256 dele é persistido, para que um vazamento do banco não exponha tokens utilizáveis.
 */
export class RefreshToken {
  readonly id: string
  readonly userId: string
  readonly tokenHash: string
  readonly expiresAt: Date
  readonly revokedAt: Date | null
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: RefreshTokenProps) {
    this.id = props.id
    this.userId = props.userId
    this.tokenHash = props.tokenHash
    this.expiresAt = props.expiresAt
    this.revokedAt = props.revokedAt
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  /** Emite um refresh token novo; devolve a entidade (a persistir) e o valor em texto puro (a entregar ao cliente). */
  static issue({ userId, expiresInDays }: IssueRefreshTokenProps): { refreshToken: RefreshToken; token: string } {
    const now = new Date()
    // 256 bits de entropia: o hash sem salt é seguro porque o token não é adivinhável
    const token = randomBytes(32).toString("base64url")

    const refreshToken = new RefreshToken({
      id: nanoid(),
      userId,
      tokenHash: RefreshToken.hash(token),
      expiresAt: new Date(now.getTime() + expiresInDays * DAY_IN_MS),
      revokedAt: null,
      createdAt: now,
      updatedAt: now
    })

    return { refreshToken, token }
  }

  /** Hash usado para buscar o token no banco a partir do valor enviado pelo cliente. */
  static hash(token: string): string {
    return createHash("sha256").update(token).digest("hex")
  }

  isExpired(now = new Date()): boolean {
    return this.expiresAt.getTime() <= now.getTime()
  }

  get isRevoked(): boolean {
    return this.revokedAt !== null
  }
}

import { Session } from "#/modules/users/domain/session.ts"
import type { SessionRepository } from "#/modules/users/infrastructure/storage/session.repository.ts"
import type { RedisClient } from "#/shared/cache/client.ts"

/**
 * Chaves no Redis (as duas expiram junto com a sessão, via `PEXPIREAT`):
 * - `session:user:{userId}`: hash com os campos da sessão (no máximo uma por usuário);
 * - `session:refresh:{refreshTokenHash}`: índice que aponta para o `userId` dono do refresh token.
 */
const SESSION_KEY_PREFIX = "session:user:"
const REFRESH_KEY_PREFIX = "session:refresh:"

const sessionKey = (userId: string) => `${SESSION_KEY_PREFIX}${userId}`
const refreshKey = (refreshTokenHash: string) => `${REFRESH_KEY_PREFIX}${refreshTokenHash}`

/**
 * Grava a sessão (KEYS[1]) e o índice do refresh token (KEYS[2]), ambos expirando em `expires_at`.
 * `PEXPIREAT` no passado apaga a chave na hora: sessão já vencida não fica gravada.
 * ARGV: jti, refresh_token_hash, expires_at, created_at, updated_at, expires_at em ms, userId.
 */
const WRITE_SESSION = `
local function write_session()
  redis.call('DEL', KEYS[1])
  redis.call('HSET', KEYS[1], 'jti', ARGV[1], 'refresh_token_hash', ARGV[2], 'expires_at', ARGV[3], 'created_at', ARGV[4], 'updated_at', ARGV[5])
  redis.call('PEXPIREAT', KEYS[1], ARGV[6])
  redis.call('SET', KEYS[2], ARGV[7])
  redis.call('PEXPIREAT', KEYS[2], ARGV[6])
end
`

/** Substitui a sessão do usuário, removendo o índice do refresh token anterior. ARGV[8]: prefixo do índice. */
const SAVE_SCRIPT = `${WRITE_SESSION}
local previous = redis.call('HGET', KEYS[1], 'refresh_token_hash')
if previous then redis.call('DEL', ARGV[8] .. previous) end
write_session()
return 1
`

/**
 * Troca a sessão só se ela ainda tiver o refresh token anterior (ARGV[8]); ARGV[9]: prefixo do índice.
 * Como o script roda atomicamente, só uma de duas renovações concorrentes passa pela comparação.
 */
const ROTATE_SCRIPT = `${WRITE_SESSION}
if redis.call('HGET', KEYS[1], 'refresh_token_hash') ~= ARGV[8] then return 0 end
redis.call('DEL', ARGV[9] .. ARGV[8])
write_session()
return 1
`

/** Apaga o índice (KEYS[1]) e a sessão do refresh token ARGV[1], se ela ainda for a dona dele; ARGV[2]: prefixo da sessão. */
const DELETE_SCRIPT = `
local user_id = redis.call('GET', KEYS[1])
if not user_id then return 0 end
local key = ARGV[2] .. user_id
if redis.call('HGET', key, 'refresh_token_hash') == ARGV[1] then redis.call('DEL', key) end
redis.call('DEL', KEYS[1])
return 1
`

/** Argumentos compartilhados pelos scripts que gravam a sessão (ver `WRITE_SESSION`). */
function writeArguments(session: Session): string[] {
  return [
    session.jti,
    session.refreshTokenHash,
    session.expiresAt.toISOString(),
    session.createdAt.toISOString(),
    session.updatedAt.toISOString(),
    String(session.expiresAt.getTime()),
    session.userId
  ]
}

function toEntity(userId: string, fields: Record<string, string>): Session {
  return new Session({
    userId,
    jti: fields.jti,
    refreshTokenHash: fields.refresh_token_hash,
    expiresAt: new Date(fields.expires_at),
    createdAt: new Date(fields.created_at),
    updatedAt: new Date(fields.updated_at)
  })
}

/**
 * Sessões no Redis: a expiração fica a cargo do próprio Redis (TTL), e as escritas que mexem em mais
 * de uma chave rodam em scripts Lua, atômicos, para a sessão e o índice nunca ficarem dessincronizados.
 */
export class RedisSessionRepository implements SessionRepository {
  private readonly redis: RedisClient

  constructor(redis: RedisClient) {
    this.redis = redis
  }

  async save(session: Session): Promise<void> {
    await this.redis.eval(SAVE_SCRIPT, {
      keys: [sessionKey(session.userId), refreshKey(session.refreshTokenHash)],
      arguments: [...writeArguments(session), REFRESH_KEY_PREFIX]
    })
  }

  async findByUserId(userId: string): Promise<Session | null> {
    const fields = await this.redis.hGetAll(sessionKey(userId))
    // Chave inexistente (ou já expirada) volta como objeto vazio
    return Object.keys(fields).length > 0 ? toEntity(userId, fields) : null
  }

  async findByRefreshTokenHash(refreshTokenHash: string): Promise<Session | null> {
    const userId = await this.redis.get(refreshKey(refreshTokenHash))
    if (!userId) return null

    const session = await this.findByUserId(userId)
    // Confere o hash: entre as duas leituras a sessão pode ter sido renovada ou substituída
    return session?.refreshTokenHash === refreshTokenHash ? session : null
  }

  async rotate(session: Session, previousRefreshTokenHash: string): Promise<boolean> {
    const rotated = await this.redis.eval(ROTATE_SCRIPT, {
      keys: [sessionKey(session.userId), refreshKey(session.refreshTokenHash)],
      arguments: [...writeArguments(session), previousRefreshTokenHash, REFRESH_KEY_PREFIX]
    })
    return rotated === 1
  }

  async deleteByRefreshTokenHash(refreshTokenHash: string): Promise<void> {
    await this.redis.eval(DELETE_SCRIPT, {
      keys: [refreshKey(refreshTokenHash)],
      arguments: [refreshTokenHash, SESSION_KEY_PREFIX]
    })
  }
}

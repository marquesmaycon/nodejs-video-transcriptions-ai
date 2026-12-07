import type { Session } from "#/modules/users/domain/session.ts"
import { RedisSessionRepository } from "#/modules/users/infrastructure/storage/session.repository.redis.ts"
import { redis } from "#/shared/cache/client.ts"

export const sessionRepository = new RedisSessionRepository(redis)

/**
 * Garante que os testes nunca limpem o banco lógico 0 do Redis (o usado no dev), já que eles rodam `FLUSHDB`.
 * O `.env.test` aponta para o banco 1.
 */
function assertTestCache(redisUrl: string | undefined) {
  const database = Number(new URL(redisUrl ?? "redis://localhost").pathname.slice(1) || 0)
  if (!database) {
    throw new Error(
      "REDIS_URL dos testes precisa apontar para um banco lógico diferente de 0 (ex.: redis://localhost:6379/1)."
    )
  }
}

export async function resetCache() {
  assertTestCache(process.env.REDIS_URL)
  await redis.flushDb()
}

/** Todas as sessões gravadas no Redis. */
export async function listSessions(): Promise<Session[]> {
  const keys = await redis.keys("session:user:*")
  const sessions = await Promise.all(
    keys.map((key) => sessionRepository.findByUserId(key.slice("session:user:".length)))
  )
  return sessions.filter((session) => session !== null)
}

/** Muda a validade gravada na sessão sem mexer no TTL da chave, para simular uma sessão vencida. */
export async function setSessionExpiresAt(userId: string, expiresAt: Date) {
  await redis.hSet(`session:user:${userId}`, "expires_at", expiresAt.toISOString())
}

export async function closeCache() {
  await redis.close()
}

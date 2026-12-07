import { createClient } from "redis"

import { env } from "#/env.ts"

export const redis = createClient({ url: env.REDIS_URL })

// Sem um listener de `error`, uma queda de conexão derruba o processo; o client reconecta sozinho
redis.on("error", (error) => console.error("Redis client error:", error))

// Conecta no carregamento do módulo: Redis fora do ar falha a subida da app, em vez da primeira requisição
await redis.connect()

/** Client do Redis recebido pelos repositórios via injeção de dependência. */
export type RedisClient = typeof redis

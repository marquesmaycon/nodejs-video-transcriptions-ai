import fastifySwagger from "@fastify/swagger"
import scalarApiReference from "@scalar/fastify-api-reference"
import type { FastifyInstance } from "fastify"
import { jsonSchemaTransform, jsonSchemaTransformObject } from "fastify-type-provider-zod"

export const DOCS_ROUTE_PREFIX = "/api/docs"

const BEARER_SCHEME = "bearerAuth"

/** Requisito de segurança das rotas privadas: token de acesso no header `Authorization: Bearer <token>`. */
export const BEARER_SECURITY = [{ [BEARER_SCHEME]: [] }]

type TransformObject = typeof jsonSchemaTransformObject

/**
 * O `jsonSchemaTransformObject` gera uma variante de entrada (`*Input`) e uma de saída para
 * todo schema registrado com `.meta({ id })`, mesmo as que nenhuma rota usa.
 * Aqui mantemos apenas os componentes alcançáveis a partir de `paths`.
 */
const pruneUnusedComponents: TransformObject = (document) => {
  const openapi = jsonSchemaTransformObject(document) as ReturnType<TransformObject> & {
    paths?: unknown
    components?: { schemas?: Record<string, unknown> }
  }
  const schemas = openapi.components?.schemas
  if (!schemas) return openapi

  const collectRefs = (value: unknown) =>
    [...JSON.stringify(value).matchAll(/"\$ref":"#\/components\/schemas\/([^"]+)"/g)].map(([, name]) => name)

  const used = new Set<string>()
  const queue = collectRefs(openapi.paths)
  while (queue.length > 0) {
    const name = queue.pop() as string
    if (used.has(name) || !(name in schemas)) continue
    used.add(name)
    queue.push(...collectRefs(schemas[name]))
  }

  openapi.components = {
    ...openapi.components,
    schemas: Object.fromEntries(Object.entries(schemas).filter(([name]) => used.has(name)))
  }

  return openapi
}

/**
 * Registra a geração do documento OpenAPI e a referência interativa do Scalar.
 * Deve ser chamado no escopo raiz e antes das rotas, para que o `@fastify/swagger`
 * capture todas elas via hook `onRoute`.
 */
export async function registerSwagger(app: FastifyInstance) {
  await app.register(fastifySwagger, {
    openapi: {
      openapi: "3.1.0",
      info: {
        title: "Video Intelligence API",
        description: "API para cadastrar e consultar vídeos e suas transcrições.",
        version: "1.0.0"
      },
      tags: [
        { name: "Auth", description: "Cadastro e autenticação de contas." },
        { name: "Videos", description: "Cadastro, listagem e detalhe de vídeos." }
      ],
      components: {
        securitySchemes: {
          [BEARER_SCHEME]: {
            type: "http",
            scheme: "bearer",
            bearerFormat: "JWT",
            description: "Token de acesso obtido em `POST /api/v2/auth/sign-in`."
          }
        }
      }
    },
    // Converte os schemas Zod das rotas em JSON Schema
    transform: jsonSchemaTransform,
    // Gera `components.schemas` a partir dos schemas registrados com `.meta({ id })`
    transformObject: pruneUnusedComponents
  })

  // Usa automaticamente o documento gerado pelo `@fastify/swagger`
  await app.register(scalarApiReference, {
    routePrefix: DOCS_ROUTE_PREFIX
  })
}

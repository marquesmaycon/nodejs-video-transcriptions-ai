import type {
  ContextConfigDefault,
  FastifySchema,
  RawReplyDefaultExpression,
  RawRequestDefaultExpression,
  RawServerDefault,
  RouteGenericInterface,
  RouteHandlerMethod
} from "fastify"
import type { ZodTypeProvider } from "fastify-type-provider-zod"

/**
 * Handler de rota tipado pelo schema Zod (params, body, response), para ser declarado
 * fora do `app.get/post/...` — por exemplo, como método de um controller.
 */
export type ZodRouteHandler<S extends FastifySchema> = RouteHandlerMethod<
  RawServerDefault,
  RawRequestDefaultExpression,
  RawReplyDefaultExpression,
  RouteGenericInterface,
  ContextConfigDefault,
  S,
  ZodTypeProvider
>

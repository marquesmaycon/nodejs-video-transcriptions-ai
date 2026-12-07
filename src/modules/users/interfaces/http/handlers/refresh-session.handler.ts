import { RefreshTokenDTO } from "#/modules/users/application/dto/refresh-token.dto.ts"
import { InvalidRefreshTokenError } from "#/modules/users/application/exceptions.ts"
import type { RefreshSessionUseCase } from "#/modules/users/application/refresh-session.use-case.ts"
import type { refreshSessionSchema } from "#/modules/users/interfaces/http/schemas/route-schemas.ts"
import { unauthorizedResponse } from "#/shared/errors/error-responses.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class RefreshSessionHandler {
  private readonly useCase: RefreshSessionUseCase

  constructor(useCase: RefreshSessionUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof refreshSessionSchema> = async (request, reply) => {
    try {
      const { accessToken, refreshToken } = await this.useCase.execute(
        new RefreshTokenDTO({ refreshToken: request.body.refresh_token })
      )

      return reply.code(200).send({ access_token: accessToken, refresh_token: refreshToken })
    } catch (error) {
      if (error instanceof InvalidRefreshTokenError) {
        return reply.code(401).send({ ...unauthorizedResponse, message: error.message })
      }
      throw error
    }
  }
}

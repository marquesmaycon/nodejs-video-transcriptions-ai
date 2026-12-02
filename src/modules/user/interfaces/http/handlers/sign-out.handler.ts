import { RefreshTokenDTO } from "#/modules/user/application/dto/refresh-token.dto.ts"
import type { SignOutUseCase } from "#/modules/user/application/sign-out.use-case.ts"
import type { signOutSchema } from "#/modules/user/interfaces/http/schemas/route-schemas.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class SignOutHandler {
  private readonly useCase: SignOutUseCase

  constructor(useCase: SignOutUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof signOutSchema> = async (request, reply) => {
    await this.useCase.execute(new RefreshTokenDTO({ refreshToken: request.body.refresh_token }))

    return reply.code(204).send(null)
  }
}

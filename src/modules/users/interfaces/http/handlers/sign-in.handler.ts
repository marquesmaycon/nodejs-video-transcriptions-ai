import { SignInDTO } from "#/modules/users/application/dto/sign-in.dto.ts"
import { InvalidCredentialsError } from "#/modules/users/application/exceptions.ts"
import type { SignInUseCase } from "#/modules/users/application/sign-in.use-case.ts"
import type { signInSchema } from "#/modules/users/interfaces/http/schemas/route-schemas.ts"
import { forbiddenResponse } from "#/shared/errors/error-responses.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class SignInHandler {
  private readonly useCase: SignInUseCase

  constructor(useCase: SignInUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof signInSchema> = async (request, reply) => {
    const { email, password } = request.body

    try {
      const { accessToken, refreshToken } = await this.useCase.execute(new SignInDTO({ email, password }))

      return reply.code(200).send({ access_token: accessToken, refresh_token: refreshToken })
    } catch (error) {
      if (error instanceof InvalidCredentialsError) {
        return reply.code(403).send(forbiddenResponse(error.message))
      }
      throw error
    }
  }
}

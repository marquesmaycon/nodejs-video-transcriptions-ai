import { SignInDTO } from "#/modules/user/application/dto/sign-in.dto.ts"
import { InvalidCredentialsError } from "#/modules/user/application/exceptions.ts"
import type { SignInUseCase } from "#/modules/user/application/sign-in.use-case.ts"
import type { signInSchema } from "#/modules/user/interfaces/http/schemas/route-schemas.ts"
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
      const user = await this.useCase.execute(new SignInDTO({ email, password }))

      return reply.code(200).send({
        id: user.id,
        first_name: user.firstName,
        last_name: user.lastName,
        email: user.email,
        active: user.active,
        created_at: user.createdAt,
        updated_at: user.updatedAt
      })
    } catch (error) {
      if (error instanceof InvalidCredentialsError) {
        return reply.code(403).send(forbiddenResponse(error.message))
      }
      throw error
    }
  }
}

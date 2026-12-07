import { SignUpDTO } from "#/modules/users/application/dto/sign-up.dto.ts"
import type { SignUpUseCase } from "#/modules/users/application/sign-up.use-case.ts"
import type { signUpSchema } from "#/modules/users/interfaces/http/schemas/route-schemas.ts"
import { conflictResponse } from "#/shared/errors/error-responses.ts"
import { EntityAlreadyExistsException } from "#/shared/exceptions/entity-already-exists.exception.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class SignUpHandler {
  private readonly useCase: SignUpUseCase

  constructor(useCase: SignUpUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof signUpSchema> = async (request, reply) => {
    const { firstName, lastName, email, password } = request.body

    try {
      await this.useCase.execute(new SignUpDTO({ firstName, lastName, email, password }))

      return reply.code(201).send({ message: "Usuário cadastrado com sucesso." })
    } catch (error) {
      if (error instanceof EntityAlreadyExistsException) {
        return reply.code(409).send(conflictResponse(error.message))
      }
      throw error
    }
  }
}

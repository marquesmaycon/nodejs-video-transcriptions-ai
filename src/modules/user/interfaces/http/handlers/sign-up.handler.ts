import { SignUpDTO } from "#/modules/user/application/dto/sign-up.dto.ts"
import type { SignUpUseCase } from "#/modules/user/application/sign-up.use-case.ts"
import type { signUpSchema } from "#/modules/user/interfaces/http/schemas/route-schemas.ts"
import type { ZodRouteHandler } from "#/shared/http/handler.ts"

export class SignUpHandler {
  private readonly useCase: SignUpUseCase

  constructor(useCase: SignUpUseCase) {
    this.useCase = useCase
  }

  handle: ZodRouteHandler<typeof signUpSchema> = async (request, reply) => {
    const { firstName, lastName, email, password } = request.body

    await this.useCase.execute(new SignUpDTO({ firstName, lastName, email, password }))

    return reply.code(201).send({ message: "Usuário cadastrado com sucesso." })
  }
}

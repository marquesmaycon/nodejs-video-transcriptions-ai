import bcrypt from "bcrypt"

import { ReturnTokenDTO } from "#/modules/user/application/dto/return-token.dto.ts"
import type { SignInDTO } from "#/modules/user/application/dto/sign-in.dto.ts"
import { InvalidCredentialsError } from "#/modules/user/application/exceptions.ts"
import type { TokenGenerator } from "#/modules/user/application/ports/token-generator.ts"
import type { UserRepository } from "#/modules/user/infrastructure/storage/repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type SignInDependencies = {
  userRepository: UserRepository
  generateToken: TokenGenerator
}

/** Verifica se o e-mail existe e se a senha confere com o hash armazenado; devolve o token de acesso. */
export class SignInUseCase implements UseCase<SignInDTO, ReturnTokenDTO> {
  private readonly deps: SignInDependencies

  constructor(deps: SignInDependencies) {
    this.deps = deps
  }

  async execute({ email, password }: SignInDTO): Promise<ReturnTokenDTO> {
    const { userRepository, generateToken } = this.deps
    const user = await userRepository.findByEmail(email)

    // Mesma exceção para e-mail inexistente e senha errada: não revela quais e-mails estão cadastrados
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new InvalidCredentialsError()
    }

    return new ReturnTokenDTO({ accessToken: generateToken({ userId: user.id }) })
  }
}

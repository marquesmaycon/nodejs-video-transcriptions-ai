import bcrypt from "bcrypt"

import { ReturnUserDTO } from "#/modules/user/application/dto/return-user.dto.ts"
import type { SignInDTO } from "#/modules/user/application/dto/sign-in.dto.ts"
import { InvalidCredentialsError } from "#/modules/user/application/exceptions.ts"
import type { UserRepository } from "#/modules/user/infrastructure/storage/repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

/** Verifica se o e-mail existe e se a senha confere com o hash armazenado; devolve o usuário autenticado. */
export class SignInUseCase implements UseCase<SignInDTO, ReturnUserDTO> {
  private readonly userRepository: UserRepository

  constructor(userRepository: UserRepository) {
    this.userRepository = userRepository
  }

  async execute({ email, password }: SignInDTO): Promise<ReturnUserDTO> {
    const user = await this.userRepository.findByEmail(email)

    // Mesma exceção para e-mail inexistente e senha errada: não revela quais e-mails estão cadastrados
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new InvalidCredentialsError()
    }

    return ReturnUserDTO.fromEntity(user)
  }
}

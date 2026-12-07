import bcrypt from "bcrypt"

import type { SignUpDTO } from "#/modules/users/application/dto/sign-up.dto.ts"
import { EmailAlreadyInUseError } from "#/modules/users/application/exceptions.ts"
import { User } from "#/modules/users/domain/user.ts"
import type { UserRepository } from "#/modules/users/infrastructure/storage/repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

const SALT_ROUNDS = 10

/** Cadastra uma nova conta na plataforma. */
export class SignUpUseCase implements UseCase<SignUpDTO, void> {
  private readonly userRepository: UserRepository

  constructor(userRepository: UserRepository) {
    this.userRepository = userRepository
  }

  async execute({ firstName, lastName, email, password }: SignUpDTO): Promise<void> {
    if (await this.userRepository.existsByEmail(email)) {
      throw new EmailAlreadyInUseError()
    }

    const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS)
    await this.userRepository.create(User.create({ firstName, lastName, email, password: hashedPassword }))
  }
}

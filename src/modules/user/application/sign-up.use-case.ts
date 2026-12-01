import type { SignUpDTO } from "#/modules/user/application/dto/sign-up.dto.ts"
import { User } from "#/modules/user/domain/user.ts"
import type { UserRepository } from "#/modules/user/infrastructure/storage/repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

/** Cadastra uma nova conta na plataforma. */
export class SignUpUseCase implements UseCase<SignUpDTO, void> {
  private readonly userRepository: UserRepository

  constructor(userRepository: UserRepository) {
    this.userRepository = userRepository
  }

  async execute({ firstName, lastName, email, password }: SignUpDTO): Promise<void> {
    await this.userRepository.create(User.create({ firstName, lastName, email, password }))
  }
}

import bcrypt from "bcrypt"

import { ReturnTokenDTO } from "#/modules/users/application/dto/return-token.dto.ts"
import type { SignInDTO } from "#/modules/users/application/dto/sign-in.dto.ts"
import { InvalidCredentialsError } from "#/modules/users/application/exceptions.ts"
import type { TokenGenerator } from "#/modules/users/application/ports/token-generator.ts"
import { Session } from "#/modules/users/domain/session.ts"
import type { UserRepository } from "#/modules/users/infrastructure/storage/repository.ts"
import type { SessionRepository } from "#/modules/users/infrastructure/storage/session.repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type SignInDependencies = {
  userRepository: UserRepository
  sessionRepository: SessionRepository
  generateToken: TokenGenerator
  /** Validade da sessão sem renovação, em dias. */
  sessionExpiresInDays: number
}

/**
 * Verifica se o e-mail existe e se a senha confere com o hash armazenado e abre uma sessão.
 * A sessão nova substitui a anterior: os tokens emitidos antes, em qualquer dispositivo, deixam de valer.
 */
export class SignInUseCase implements UseCase<SignInDTO, ReturnTokenDTO> {
  private readonly deps: SignInDependencies

  constructor(deps: SignInDependencies) {
    this.deps = deps
  }

  async execute({ email, password }: SignInDTO): Promise<ReturnTokenDTO> {
    const { userRepository, sessionRepository, generateToken, sessionExpiresInDays } = this.deps
    const user = await userRepository.findByEmail(email)

    // Mesma exceção para e-mail inexistente e senha errada: não revela quais e-mails estão cadastrados
    if (!user || !(await bcrypt.compare(password, user.password))) {
      throw new InvalidCredentialsError()
    }

    const { session, refreshToken } = Session.start({ userId: user.id, expiresInDays: sessionExpiresInDays })
    await sessionRepository.save(session)

    return new ReturnTokenDTO({ accessToken: generateToken({ userId: user.id, jti: session.jti }), refreshToken })
  }
}

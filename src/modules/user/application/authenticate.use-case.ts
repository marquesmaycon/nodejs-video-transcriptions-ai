import type { AuthenticateDTO } from "#/modules/user/application/dto/authenticate.dto.ts"
import { ReturnUserDTO } from "#/modules/user/application/dto/return-user.dto.ts"
import { InvalidAccessTokenError } from "#/modules/user/application/exceptions.ts"
import type { TokenVerifier } from "#/modules/user/application/ports/token-verifier.ts"
import type { UserRepository } from "#/modules/user/infrastructure/storage/repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type AuthenticateDependencies = {
  userRepository: UserRepository
  verifyToken: TokenVerifier
}

/** Valida o token de acesso e devolve o usuário dono dele, desde que ainda exista e esteja ativo. */
export class AuthenticateUseCase implements UseCase<AuthenticateDTO, ReturnUserDTO> {
  private readonly deps: AuthenticateDependencies

  constructor(deps: AuthenticateDependencies) {
    this.deps = deps
  }

  async execute({ accessToken }: AuthenticateDTO): Promise<ReturnUserDTO> {
    const { userRepository, verifyToken } = this.deps

    const payload = verifyToken(accessToken)
    if (!payload) throw new InvalidAccessTokenError()

    // O token pode sobreviver à conta: usuário removido ou desativado depois do sign-in perde o acesso
    const user = await userRepository.findById(payload.userId)
    if (!user?.active) throw new InvalidAccessTokenError()

    return ReturnUserDTO.fromEntity(user)
  }
}

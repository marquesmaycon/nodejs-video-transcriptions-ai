import type { AuthenticateDTO } from "#/modules/users/application/dto/authenticate.dto.ts"
import { ReturnUserDTO } from "#/modules/users/application/dto/return-user.dto.ts"
import { InvalidAccessTokenError } from "#/modules/users/application/exceptions.ts"
import type { TokenVerifier } from "#/modules/users/application/ports/token-verifier.ts"
import type { UserRepository } from "#/modules/users/infrastructure/storage/repository.ts"
import type { SessionRepository } from "#/modules/users/infrastructure/storage/session.repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type AuthenticateDependencies = {
  userRepository: UserRepository
  sessionRepository: SessionRepository
  verifyToken: TokenVerifier
}

/**
 * Valida o token de acesso e devolve o usuário dono dele. Além da assinatura e da validade do JWT,
 * exige que o token seja o da sessão ativa do usuário: depois de um refresh, de um sign-out ou de
 * um novo sign-in, o token anterior deixa de valer na hora, sem esperar o `exp`.
 */
export class AuthenticateUseCase implements UseCase<AuthenticateDTO, ReturnUserDTO> {
  private readonly deps: AuthenticateDependencies

  constructor(deps: AuthenticateDependencies) {
    this.deps = deps
  }

  async execute({ accessToken }: AuthenticateDTO): Promise<ReturnUserDTO> {
    const { userRepository, sessionRepository, verifyToken } = this.deps

    const payload = verifyToken(accessToken)
    if (!payload) throw new InvalidAccessTokenError()

    const [session, user] = await Promise.all([
      sessionRepository.findByUserId(payload.userId),
      userRepository.findById(payload.userId)
    ])

    if (!session || session.isExpired() || !session.isCurrentAccessToken(payload.jti)) {
      throw new InvalidAccessTokenError()
    }

    // O token pode sobreviver à conta: usuário removido ou desativado depois do sign-in perde o acesso
    if (!user?.active) throw new InvalidAccessTokenError()

    return ReturnUserDTO.fromEntity(user)
  }
}

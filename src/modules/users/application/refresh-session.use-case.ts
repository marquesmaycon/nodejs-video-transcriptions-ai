import type { RefreshTokenDTO } from "#/modules/users/application/dto/refresh-token.dto.ts"
import { ReturnTokenDTO } from "#/modules/users/application/dto/return-token.dto.ts"
import { InvalidRefreshTokenError } from "#/modules/users/application/exceptions.ts"
import type { TokenGenerator } from "#/modules/users/application/ports/token-generator.ts"
import { Session } from "#/modules/users/domain/session.ts"
import type { UserRepository } from "#/modules/users/infrastructure/storage/repository.ts"
import type { SessionRepository } from "#/modules/users/infrastructure/storage/session.repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type RefreshSessionDependencies = {
  userRepository: UserRepository
  sessionRepository: SessionRepository
  generateToken: TokenGenerator
  /** Validade da sessão sem renovação, em dias (recontada a cada renovação). */
  sessionExpiresInDays: number
}

/**
 * Troca o refresh token da sessão por um novo par de tokens, sem reenviar as credenciais.
 * Rotação: o refresh token e o token de acesso anteriores deixam de valer, então um refresh token
 * já usado não é mais encontrado.
 */
export class RefreshSessionUseCase implements UseCase<RefreshTokenDTO, ReturnTokenDTO> {
  private readonly deps: RefreshSessionDependencies

  constructor(deps: RefreshSessionDependencies) {
    this.deps = deps
  }

  async execute({ refreshToken }: RefreshTokenDTO): Promise<ReturnTokenDTO> {
    const { userRepository, sessionRepository, generateToken, sessionExpiresInDays } = this.deps

    const current = await sessionRepository.findByRefreshTokenHash(Session.hashRefreshToken(refreshToken))
    if (!current || current.isExpired()) throw new InvalidRefreshTokenError()

    // A sessão não sobrevive à conta: usuário removido ou desativado não renova o acesso
    const user = await userRepository.findById(current.userId)
    if (!user?.active) throw new InvalidRefreshTokenError()

    const { session, refreshToken: newRefreshToken } = current.rotate(sessionExpiresInDays)
    // `false`: outra renovação concorrente com o mesmo refresh token chegou antes
    if (!(await sessionRepository.rotate(session, current.refreshTokenHash))) throw new InvalidRefreshTokenError()

    return new ReturnTokenDTO({
      accessToken: generateToken({ userId: user.id, jti: session.jti }),
      refreshToken: newRefreshToken
    })
  }
}

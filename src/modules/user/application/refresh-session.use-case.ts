import { IssueTokensDTO } from "#/modules/user/application/dto/issue-tokens.dto.ts"
import type { RefreshTokenDTO } from "#/modules/user/application/dto/refresh-token.dto.ts"
import type { ReturnTokenDTO } from "#/modules/user/application/dto/return-token.dto.ts"
import { InvalidRefreshTokenError } from "#/modules/user/application/exceptions.ts"
import type { IssueTokensUseCase } from "#/modules/user/application/issue-tokens.use-case.ts"
import { RefreshToken } from "#/modules/user/domain/refresh-token.ts"
import type { RefreshTokenRepository } from "#/modules/user/infrastructure/storage/refresh-token.repository.ts"
import type { UserRepository } from "#/modules/user/infrastructure/storage/repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type RefreshSessionDependencies = {
  userRepository: UserRepository
  refreshTokenRepository: RefreshTokenRepository
  issueTokens: IssueTokensUseCase
}

/**
 * Troca um refresh token válido por um novo par de tokens, com rotação: o token usado é revogado
 * e não vale de novo. Apresentar um token já revogado indica que ele vazou (o cliente legítimo
 * ou um atacante já o usou), então todas as sessões do usuário são encerradas.
 */
export class RefreshSessionUseCase implements UseCase<RefreshTokenDTO, ReturnTokenDTO> {
  private readonly deps: RefreshSessionDependencies

  constructor(deps: RefreshSessionDependencies) {
    this.deps = deps
  }

  async execute({ refreshToken }: RefreshTokenDTO): Promise<ReturnTokenDTO> {
    const { userRepository, refreshTokenRepository, issueTokens } = this.deps

    const stored = await refreshTokenRepository.findByHash(RefreshToken.hash(refreshToken))
    if (!stored || stored.isExpired()) throw new InvalidRefreshTokenError()

    // Reuso de um token já rotacionado; `revoke` devolvendo false cobre o reuso concorrente
    if (stored.isRevoked || !(await refreshTokenRepository.revoke(stored.id))) {
      await refreshTokenRepository.revokeAllByUserId(stored.userId)
      throw new InvalidRefreshTokenError()
    }

    // A sessão não sobrevive à conta: usuário removido ou desativado não renova o acesso
    const user = await userRepository.findById(stored.userId)
    if (!user?.active) throw new InvalidRefreshTokenError()

    return issueTokens.execute(new IssueTokensDTO({ userId: user.id }))
  }
}

import type { IssueTokensDTO } from "#/modules/user/application/dto/issue-tokens.dto.ts"
import { ReturnTokenDTO } from "#/modules/user/application/dto/return-token.dto.ts"
import type { TokenGenerator } from "#/modules/user/application/ports/token-generator.ts"
import { RefreshToken } from "#/modules/user/domain/refresh-token.ts"
import type { RefreshTokenRepository } from "#/modules/user/infrastructure/storage/refresh-token.repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

export type IssueTokensDependencies = {
  refreshTokenRepository: RefreshTokenRepository
  generateToken: TokenGenerator
  /** Validade do refresh token, em dias. */
  refreshTokenExpiresInDays: number
}

/**
 * Abre uma sessão para um usuário já autenticado: emite o token de acesso (curto) e
 * persiste um refresh token (longo) para renová-lo sem reenviar as credenciais.
 */
export class IssueTokensUseCase implements UseCase<IssueTokensDTO, ReturnTokenDTO> {
  private readonly deps: IssueTokensDependencies

  constructor(deps: IssueTokensDependencies) {
    this.deps = deps
  }

  async execute({ userId }: IssueTokensDTO): Promise<ReturnTokenDTO> {
    const { refreshTokenRepository, generateToken, refreshTokenExpiresInDays } = this.deps

    const { refreshToken, token } = RefreshToken.issue({ userId, expiresInDays: refreshTokenExpiresInDays })
    await refreshTokenRepository.create(refreshToken)

    return new ReturnTokenDTO({ accessToken: generateToken({ userId }), refreshToken: token })
  }
}

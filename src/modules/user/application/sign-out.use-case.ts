import type { RefreshTokenDTO } from "#/modules/user/application/dto/refresh-token.dto.ts"
import { RefreshToken } from "#/modules/user/domain/refresh-token.ts"
import type { RefreshTokenRepository } from "#/modules/user/infrastructure/storage/refresh-token.repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

/**
 * Encerra a sessão revogando o refresh token. É idempotente: token desconhecido ou já revogado
 * não gera erro. O token de acesso já emitido continua válido até expirar (por isso ele é curto).
 */
export class SignOutUseCase implements UseCase<RefreshTokenDTO, void> {
  private readonly refreshTokenRepository: RefreshTokenRepository

  constructor(refreshTokenRepository: RefreshTokenRepository) {
    this.refreshTokenRepository = refreshTokenRepository
  }

  async execute({ refreshToken }: RefreshTokenDTO): Promise<void> {
    const stored = await this.refreshTokenRepository.findByHash(RefreshToken.hash(refreshToken))
    if (stored) await this.refreshTokenRepository.revoke(stored.id)
  }
}

import type { RefreshTokenDTO } from "#/modules/user/application/dto/refresh-token.dto.ts"
import { Session } from "#/modules/user/domain/session.ts"
import type { SessionRepository } from "#/modules/user/infrastructure/storage/session.repository.ts"
import type { UseCase } from "#/shared/application/use-case.ts"

/**
 * Encerra a sessão dona do refresh token: ele e o token de acesso atual deixam de valer na hora.
 * É idempotente: refresh token desconhecido ou de uma sessão já encerrada não gera erro.
 */
export class SignOutUseCase implements UseCase<RefreshTokenDTO, void> {
  private readonly sessionRepository: SessionRepository

  constructor(sessionRepository: SessionRepository) {
    this.sessionRepository = sessionRepository
  }

  async execute({ refreshToken }: RefreshTokenDTO): Promise<void> {
    await this.sessionRepository.deleteByRefreshTokenHash(Session.hashRefreshToken(refreshToken))
  }
}

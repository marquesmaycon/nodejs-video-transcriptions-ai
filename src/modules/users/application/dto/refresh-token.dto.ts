/** Entrada de `RefreshSessionUseCase` e `SignOutUseCase`: o refresh token enviado pelo cliente. */
export class RefreshTokenDTO {
  readonly refreshToken: string

  constructor({ refreshToken }: RefreshTokenDTO) {
    this.refreshToken = refreshToken
  }
}

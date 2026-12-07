/** Saída de `SignInUseCase` e `RefreshSessionUseCase`: o par de tokens da sessão. */
export class ReturnTokenDTO {
  readonly accessToken: string
  readonly refreshToken: string

  constructor({ accessToken, refreshToken }: ReturnTokenDTO) {
    this.accessToken = accessToken
    this.refreshToken = refreshToken
  }
}

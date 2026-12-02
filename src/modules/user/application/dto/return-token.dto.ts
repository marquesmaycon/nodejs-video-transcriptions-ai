/** Saída de `SignInUseCase`: o token de acesso do usuário autenticado. */
export class ReturnTokenDTO {
  readonly accessToken: string

  constructor({ accessToken }: ReturnTokenDTO) {
    this.accessToken = accessToken
  }
}

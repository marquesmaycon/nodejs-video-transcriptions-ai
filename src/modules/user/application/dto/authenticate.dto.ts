/** Entrada de `AuthenticateUseCase`: o token de acesso enviado pelo cliente. */
export class AuthenticateDTO {
  readonly accessToken: string

  constructor({ accessToken }: AuthenticateDTO) {
    this.accessToken = accessToken
  }
}

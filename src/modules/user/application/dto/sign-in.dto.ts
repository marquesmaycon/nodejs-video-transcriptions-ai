/** Entrada de `SignInUseCase`. */
export class SignInDTO {
  readonly email: string
  readonly password: string

  constructor({ email, password }: SignInDTO) {
    this.email = email
    this.password = password
  }
}

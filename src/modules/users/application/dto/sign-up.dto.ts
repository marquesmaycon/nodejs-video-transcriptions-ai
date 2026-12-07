/** Entrada de `SignUpUseCase`. */
export class SignUpDTO {
  readonly firstName: string
  readonly lastName: string
  readonly email: string
  readonly password: string

  constructor({ firstName, lastName, email, password }: SignUpDTO) {
    this.firstName = firstName
    this.lastName = lastName
    this.email = email
    this.password = password
  }
}

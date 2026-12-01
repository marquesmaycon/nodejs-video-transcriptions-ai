import { nanoid } from "nanoid"

export type UserProps = {
  id: string
  firstName: string
  lastName: string
  email: string
  password: string
  active: boolean
  createdAt: Date
  updatedAt: Date
}

export type CreateUserProps = Pick<UserProps, "firstName" | "lastName" | "email" | "password">

/** Entidade que representa uma conta da plataforma. */
export class User {
  readonly id: string
  readonly firstName: string
  readonly lastName: string
  readonly email: string
  readonly password: string
  readonly active: boolean
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: UserProps) {
    this.id = props.id
    this.firstName = props.firstName
    this.lastName = props.lastName
    this.email = props.email
    this.password = props.password
    this.active = props.active
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  /** Cria um usuário novo, ativo, com os dados informados no cadastro. */
  static create({ firstName, lastName, email, password }: CreateUserProps): User {
    const now = new Date()

    return new User({
      id: nanoid(),
      firstName,
      lastName,
      email,
      password,
      active: true,
      createdAt: now,
      updatedAt: now
    })
  }
}

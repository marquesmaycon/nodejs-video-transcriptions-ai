import { nanoid } from "nanoid"

import { DEFAULT_USER_ROLE, type UserRole } from "#/modules/users/domain/role.ts"

export type UserProps = {
  id: string
  firstName: string
  lastName: string
  email: string
  password: string
  active: boolean
  role: UserRole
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
  readonly role: UserRole
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: UserProps) {
    this.id = props.id
    this.firstName = props.firstName
    this.lastName = props.lastName
    this.email = props.email
    this.password = props.password
    this.active = props.active
    this.role = props.role
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  /** Cria um usuário novo, ativo e com o papel padrão (`USER`), com os dados informados no cadastro. */
  static create({ firstName, lastName, email, password }: CreateUserProps): User {
    const now = new Date()

    return new User({
      id: nanoid(),
      firstName,
      lastName,
      email,
      password,
      active: true,
      role: DEFAULT_USER_ROLE,
      createdAt: now,
      updatedAt: now
    })
  }
}

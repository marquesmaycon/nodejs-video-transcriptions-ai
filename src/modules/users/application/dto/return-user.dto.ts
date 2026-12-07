import type { UserRole } from "#/modules/users/domain/role.ts"
import type { User } from "#/modules/users/domain/user.ts"

/** Usuário como a camada de aplicação o devolve, sem o hash da senha. */
export class ReturnUserDTO {
  readonly id: string
  readonly firstName: string
  readonly lastName: string
  readonly email: string
  readonly active: boolean
  readonly role: UserRole
  readonly createdAt: Date
  readonly updatedAt: Date

  constructor(props: ReturnUserDTO) {
    this.id = props.id
    this.firstName = props.firstName
    this.lastName = props.lastName
    this.email = props.email
    this.active = props.active
    this.role = props.role
    this.createdAt = props.createdAt
    this.updatedAt = props.updatedAt
  }

  /** Converte a entidade no DTO de saída. */
  static fromEntity(user: User): ReturnUserDTO {
    return new ReturnUserDTO({
      id: user.id,
      firstName: user.firstName,
      lastName: user.lastName,
      email: user.email,
      active: user.active,
      role: user.role,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt
    })
  }
}

import type { User } from "#/modules/users/domain/user.ts"

export interface UserRepository {
  existsByEmail(email: string): Promise<boolean>
  findByEmail(email: string): Promise<User | null>
  findById(id: string): Promise<User | null>
  create(user: User): Promise<void>
}

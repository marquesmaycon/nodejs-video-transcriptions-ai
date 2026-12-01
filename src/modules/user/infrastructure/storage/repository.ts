import type { User } from "#/modules/user/domain/user.ts"

export interface UserRepository {
  existsByEmail(email: string): Promise<boolean>
  create(user: User): Promise<void>
}

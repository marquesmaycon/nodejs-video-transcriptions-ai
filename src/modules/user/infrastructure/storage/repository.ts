import type { User } from "#/modules/user/domain/user.ts"

export interface UserRepository {
  create(user: User): Promise<void>
}

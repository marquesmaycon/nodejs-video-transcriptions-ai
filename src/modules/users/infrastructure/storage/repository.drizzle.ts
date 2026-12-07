import { eq } from "drizzle-orm"

import { User } from "#/modules/users/domain/user.ts"
import type { UserRepository } from "#/modules/users/infrastructure/storage/repository.ts"
import { type UserRow, users } from "#/modules/users/infrastructure/storage/tables.ts"
import type { Database } from "#/shared/database/client.ts"

function toEntity(row: UserRow): User {
  return new User({
    id: row.id,
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    password: row.password,
    active: row.active,
    role: row.role,
    createdAt: row.created_at,
    updatedAt: row.updated_at
  })
}

export class DrizzleUserRepository implements UserRepository {
  private readonly db: Database

  constructor(db: Database) {
    this.db = db
  }

  async existsByEmail(email: string): Promise<boolean> {
    const [row] = await this.db.select({ id: users.id }).from(users).where(eq(users.email, email)).limit(1)
    return row !== undefined
  }

  async findByEmail(email: string): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email)).limit(1)
    return row ? toEntity(row) : null
  }

  async findById(id: string): Promise<User | null> {
    const [row] = await this.db.select().from(users).where(eq(users.id, id)).limit(1)
    return row ? toEntity(row) : null
  }

  async create(user: User): Promise<void> {
    await this.db.insert(users).values({
      id: user.id,
      first_name: user.firstName,
      last_name: user.lastName,
      email: user.email,
      password: user.password,
      active: user.active,
      role: user.role,
      created_at: user.createdAt,
      updated_at: user.updatedAt
    })
  }
}

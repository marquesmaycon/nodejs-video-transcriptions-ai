import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { DEFAULT_USER_ROLE, roleHasPermission } from "#/modules/users/domain/role.ts"
import { User } from "#/modules/users/domain/user.ts"

describe("papéis (RBAC)", () => {
  it("USER só tem permissão de leitura", () => {
    assert.equal(roleHasPermission("USER", "read"), true)
    assert.equal(roleHasPermission("USER", "write"), false)
  })

  it("ADMIN tem permissão de leitura e de escrita", () => {
    assert.equal(roleHasPermission("ADMIN", "read"), true)
    assert.equal(roleHasPermission("ADMIN", "write"), true)
  })

  it("toda conta nova nasce com o papel USER", () => {
    const user = User.create({ firstName: "Maria", lastName: "Silva", email: "maria@example.com", password: "hash" })

    assert.equal(DEFAULT_USER_ROLE, "USER")
    assert.equal(user.role, "USER")
  })
})

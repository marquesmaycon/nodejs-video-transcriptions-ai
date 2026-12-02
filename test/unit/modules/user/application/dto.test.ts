import assert from "node:assert/strict"
import { describe, it } from "node:test"

import { AuthenticateDTO } from "#/modules/user/application/dto/authenticate.dto.ts"
import { IssueTokensDTO } from "#/modules/user/application/dto/issue-tokens.dto.ts"
import { RefreshTokenDTO } from "#/modules/user/application/dto/refresh-token.dto.ts"
import { ReturnTokenDTO } from "#/modules/user/application/dto/return-token.dto.ts"
import { ReturnUserDTO } from "#/modules/user/application/dto/return-user.dto.ts"
import { SignInDTO } from "#/modules/user/application/dto/sign-in.dto.ts"
import { SignUpDTO } from "#/modules/user/application/dto/sign-up.dto.ts"
import { User } from "#/modules/user/domain/user.ts"

describe("user DTOs", () => {
  it("SignUpDTO guarda os dados do cadastro", () => {
    const input = { firstName: "Maria", lastName: "Silva", email: "maria@example.com", password: "abc" }
    assert.deepEqual({ ...new SignUpDTO(input) }, input)
  })

  it("SignInDTO guarda e-mail e senha", () => {
    const input = { email: "maria@example.com", password: "abc" }
    assert.deepEqual({ ...new SignInDTO(input) }, input)
  })

  it("AuthenticateDTO guarda o token de acesso", () => {
    const input = { accessToken: "jwt" }
    assert.deepEqual({ ...new AuthenticateDTO(input) }, input)
  })

  it("ReturnTokenDTO guarda o token de acesso e o refresh token", () => {
    const input = { accessToken: "jwt", refreshToken: "opaco" }
    assert.deepEqual({ ...new ReturnTokenDTO(input) }, input)
  })

  it("IssueTokensDTO guarda o id do usuário", () => {
    const input = { userId: "usr_1" }
    assert.deepEqual({ ...new IssueTokensDTO(input) }, input)
  })

  it("RefreshTokenDTO guarda o refresh token", () => {
    const input = { refreshToken: "opaco" }
    assert.deepEqual({ ...new RefreshTokenDTO(input) }, input)
  })

  describe("ReturnUserDTO.fromEntity", () => {
    it("converte a entidade num DTO sem o hash da senha", () => {
      const createdAt = new Date("2026-01-01T00:00:00.000Z")
      const updatedAt = new Date("2026-01-02T00:00:00.000Z")
      const user = new User({
        id: "usr_1",
        firstName: "Maria",
        lastName: "Silva",
        email: "maria@example.com",
        password: "$2b$10$hash",
        active: true,
        createdAt,
        updatedAt
      })

      const dto = ReturnUserDTO.fromEntity(user)

      assert.ok(dto instanceof ReturnUserDTO)
      assert.ok(!(dto instanceof User))
      assert.deepEqual(
        { ...dto },
        {
          id: "usr_1",
          firstName: "Maria",
          lastName: "Silva",
          email: "maria@example.com",
          active: true,
          createdAt,
          updatedAt
        }
      )
    })
  })
})

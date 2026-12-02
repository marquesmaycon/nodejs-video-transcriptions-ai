import assert from "node:assert/strict"
import { describe, it } from "node:test"

import bcrypt from "bcrypt"

import { ReturnTokenDTO } from "#/modules/user/application/dto/return-token.dto.ts"
import { SignInDTO } from "#/modules/user/application/dto/sign-in.dto.ts"
import { SignUpDTO } from "#/modules/user/application/dto/sign-up.dto.ts"
import { EmailAlreadyInUseError, InvalidCredentialsError } from "#/modules/user/application/exceptions.ts"
import type { TokenGenerator, TokenPayload } from "#/modules/user/application/ports/token-generator.ts"
import { SignInUseCase } from "#/modules/user/application/sign-in.use-case.ts"
import { SignUpUseCase } from "#/modules/user/application/sign-up.use-case.ts"
import { User } from "#/modules/user/domain/user.ts"
import type { UserRepository } from "#/modules/user/infrastructure/storage/repository.ts"

function makeRepository(users: User[] = []): UserRepository {
  return {
    existsByEmail: async (email) => users.some((user) => user.email === email),
    findByEmail: async (email) => users.find((user) => user.email === email) ?? null,
    create: async (user) => {
      users.push(user)
    }
  }
}

function makeTokenGenerator(calls: TokenPayload[] = []): TokenGenerator {
  return (payload) => {
    calls.push(payload)
    return `token-${payload.userId}`
  }
}

const signUpInput = {
  firstName: "Maria",
  lastName: "Silva",
  email: "maria.silva@example.com",
  password: "s3nh4-f0rt3"
}

async function makeUser(password = "s3nh4-f0rt3"): Promise<User> {
  return User.create({ ...signUpInput, password: await bcrypt.hash(password, 4) })
}

describe("user use cases", () => {
  describe("SignUpUseCase", () => {
    it("cria um usuário ativo com os dados informados", async () => {
      const users: User[] = []
      const useCase = new SignUpUseCase(makeRepository(users))

      await useCase.execute(new SignUpDTO(signUpInput))

      assert.equal(users.length, 1)
      const [user] = users
      assert.equal(user?.firstName, "Maria")
      assert.equal(user?.lastName, "Silva")
      assert.equal(user?.email, "maria.silva@example.com")
      assert.equal(user?.active, true)
    })

    it("grava o hash bcrypt da senha, nunca a senha em texto puro", async () => {
      const users: User[] = []
      const useCase = new SignUpUseCase(makeRepository(users))

      await useCase.execute(new SignUpDTO(signUpInput))

      const hash = users[0]?.password ?? ""
      assert.notEqual(hash, "s3nh4-f0rt3")
      assert.ok(await bcrypt.compare("s3nh4-f0rt3", hash))
    })

    it("lança EmailAlreadyInUseError se o e-mail já está cadastrado e não cria nada", async () => {
      const users = [await makeUser()]
      const useCase = new SignUpUseCase(makeRepository(users))

      await assert.rejects(useCase.execute(new SignUpDTO(signUpInput)), EmailAlreadyInUseError)
      assert.equal(users.length, 1)
    })
  })

  describe("SignInUseCase", () => {
    it("devolve o token de acesso gerado para o id do usuário", async () => {
      const user = await makeUser()
      const calls: TokenPayload[] = []
      const useCase = new SignInUseCase({
        userRepository: makeRepository([user]),
        generateToken: makeTokenGenerator(calls)
      })

      const result = await useCase.execute(new SignInDTO({ email: user.email, password: "s3nh4-f0rt3" }))

      assert.ok(result instanceof ReturnTokenDTO)
      assert.deepEqual({ ...result }, { accessToken: `token-${user.id}` })
      assert.deepEqual(calls, [{ userId: user.id }])
    })

    it("lança InvalidCredentialsError se a senha não confere", async () => {
      const user = await makeUser()
      const calls: TokenPayload[] = []
      const useCase = new SignInUseCase({
        userRepository: makeRepository([user]),
        generateToken: makeTokenGenerator(calls)
      })

      await assert.rejects(
        useCase.execute(new SignInDTO({ email: user.email, password: "senha-errada" })),
        InvalidCredentialsError
      )
      assert.equal(calls.length, 0)
    })

    it("lança InvalidCredentialsError se o e-mail não existe", async () => {
      const useCase = new SignInUseCase({ userRepository: makeRepository(), generateToken: makeTokenGenerator() })

      await assert.rejects(
        useCase.execute(new SignInDTO({ email: "ninguem@example.com", password: "s3nh4-f0rt3" })),
        InvalidCredentialsError
      )
    })
  })
})

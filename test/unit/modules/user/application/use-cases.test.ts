import assert from "node:assert/strict"
import { describe, it } from "node:test"

import bcrypt from "bcrypt"

import { AuthenticateUseCase } from "#/modules/user/application/authenticate.use-case.ts"
import { AuthenticateDTO } from "#/modules/user/application/dto/authenticate.dto.ts"
import { IssueTokensDTO } from "#/modules/user/application/dto/issue-tokens.dto.ts"
import { RefreshTokenDTO } from "#/modules/user/application/dto/refresh-token.dto.ts"
import { ReturnTokenDTO } from "#/modules/user/application/dto/return-token.dto.ts"
import { ReturnUserDTO } from "#/modules/user/application/dto/return-user.dto.ts"
import { SignInDTO } from "#/modules/user/application/dto/sign-in.dto.ts"
import { SignUpDTO } from "#/modules/user/application/dto/sign-up.dto.ts"
import {
  EmailAlreadyInUseError,
  InvalidAccessTokenError,
  InvalidCredentialsError,
  InvalidRefreshTokenError
} from "#/modules/user/application/exceptions.ts"
import { IssueTokensUseCase } from "#/modules/user/application/issue-tokens.use-case.ts"
import type { TokenGenerator, TokenPayload } from "#/modules/user/application/ports/token-generator.ts"
import type { TokenVerifier } from "#/modules/user/application/ports/token-verifier.ts"
import { RefreshSessionUseCase } from "#/modules/user/application/refresh-session.use-case.ts"
import { SignInUseCase } from "#/modules/user/application/sign-in.use-case.ts"
import { SignOutUseCase } from "#/modules/user/application/sign-out.use-case.ts"
import { SignUpUseCase } from "#/modules/user/application/sign-up.use-case.ts"
import { RefreshToken } from "#/modules/user/domain/refresh-token.ts"
import { User } from "#/modules/user/domain/user.ts"
import type { RefreshTokenRepository } from "#/modules/user/infrastructure/storage/refresh-token.repository.ts"
import type { UserRepository } from "#/modules/user/infrastructure/storage/repository.ts"

function makeRepository(users: User[] = []): UserRepository {
  return {
    existsByEmail: async (email) => users.some((user) => user.email === email),
    findByEmail: async (email) => users.find((user) => user.email === email) ?? null,
    findById: async (id) => users.find((user) => user.id === id) ?? null,
    create: async (user) => {
      users.push(user)
    }
  }
}

/** Repositório em memória; `tokens` é mutado para que o teste inspecione o estado. */
function makeRefreshTokenRepository(tokens: RefreshToken[] = []): RefreshTokenRepository {
  const revokeAt = (index: number) => {
    tokens[index] = new RefreshToken({ ...(tokens[index] as RefreshToken), revokedAt: new Date() })
  }
  return {
    create: async (refreshToken) => {
      tokens.push(refreshToken)
    },
    findByHash: async (tokenHash) => tokens.find((token) => token.tokenHash === tokenHash) ?? null,
    revoke: async (id) => {
      const index = tokens.findIndex((token) => token.id === id && !token.isRevoked)
      if (index === -1) return false
      revokeAt(index)
      return true
    },
    revokeAllByUserId: async (userId) => {
      tokens.forEach((token, index) => {
        if (token.userId === userId && !token.isRevoked) revokeAt(index)
      })
    }
  }
}

/** Emite um refresh token do usuário e o grava em `tokens`; devolve o valor em texto puro. */
function seedRefreshToken(tokens: RefreshToken[], userId: string, overrides: Partial<RefreshToken> = {}): string {
  const { refreshToken, token } = RefreshToken.issue({ userId, expiresInDays: 7 })
  tokens.push(new RefreshToken({ ...refreshToken, ...overrides }))
  return token
}

function makeIssueTokens(tokens: RefreshToken[] = [], calls: TokenPayload[] = []) {
  return new IssueTokensUseCase({
    refreshTokenRepository: makeRefreshTokenRepository(tokens),
    generateToken: makeTokenGenerator(calls),
    refreshTokenExpiresInDays: 7
  })
}

function makeTokenGenerator(calls: TokenPayload[] = []): TokenGenerator {
  return (payload) => {
    calls.push(payload)
    return `token-${payload.userId}`
  }
}

/** Aceita apenas tokens no formato `token-<userId>`, como os de `makeTokenGenerator`. */
const fakeVerifyToken: TokenVerifier = (token) =>
  token.startsWith("token-") ? { userId: token.slice("token-".length) } : null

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

  describe("IssueTokensUseCase", () => {
    it("devolve o token de acesso e persiste o hash do refresh token do usuário", async () => {
      const tokens: RefreshToken[] = []
      const calls: TokenPayload[] = []

      const result = await makeIssueTokens(tokens, calls).execute(new IssueTokensDTO({ userId: "usr_1" }))

      assert.ok(result instanceof ReturnTokenDTO)
      assert.equal(result.accessToken, "token-usr_1")
      assert.deepEqual(calls, [{ userId: "usr_1" }])
      assert.equal(tokens.length, 1)
      assert.equal(tokens[0]?.userId, "usr_1")
      assert.equal(tokens[0]?.tokenHash, RefreshToken.hash(result.refreshToken))
      assert.equal(tokens[0]?.isRevoked, false)
    })

    it("usa a validade configurada para o refresh token", async () => {
      const tokens: RefreshToken[] = []
      const useCase = new IssueTokensUseCase({
        refreshTokenRepository: makeRefreshTokenRepository(tokens),
        generateToken: makeTokenGenerator(),
        refreshTokenExpiresInDays: 30
      })

      await useCase.execute(new IssueTokensDTO({ userId: "usr_1" }))

      const [token] = tokens
      assert.equal((token?.expiresAt.getTime() ?? 0) - (token?.createdAt.getTime() ?? 0), 30 * 24 * 60 * 60 * 1000)
    })
  })

  describe("SignInUseCase", () => {
    it("abre uma sessão para o usuário: token de acesso e refresh token", async () => {
      const user = await makeUser()
      const tokens: RefreshToken[] = []
      const calls: TokenPayload[] = []
      const useCase = new SignInUseCase({
        userRepository: makeRepository([user]),
        issueTokens: makeIssueTokens(tokens, calls)
      })

      const result = await useCase.execute(new SignInDTO({ email: user.email, password: "s3nh4-f0rt3" }))

      assert.ok(result instanceof ReturnTokenDTO)
      assert.equal(result.accessToken, `token-${user.id}`)
      assert.equal(tokens[0]?.tokenHash, RefreshToken.hash(result.refreshToken))
      assert.deepEqual(calls, [{ userId: user.id }])
    })

    it("lança InvalidCredentialsError se a senha não confere e não abre sessão", async () => {
      const user = await makeUser()
      const tokens: RefreshToken[] = []
      const calls: TokenPayload[] = []
      const useCase = new SignInUseCase({
        userRepository: makeRepository([user]),
        issueTokens: makeIssueTokens(tokens, calls)
      })

      await assert.rejects(
        useCase.execute(new SignInDTO({ email: user.email, password: "senha-errada" })),
        InvalidCredentialsError
      )
      assert.equal(calls.length, 0)
      assert.equal(tokens.length, 0)
    })

    it("lança InvalidCredentialsError se o e-mail não existe", async () => {
      const useCase = new SignInUseCase({ userRepository: makeRepository(), issueTokens: makeIssueTokens() })

      await assert.rejects(
        useCase.execute(new SignInDTO({ email: "ninguem@example.com", password: "s3nh4-f0rt3" })),
        InvalidCredentialsError
      )
    })
  })

  describe("RefreshSessionUseCase", () => {
    async function setup({ active = true } = {}) {
      const user = new User({ ...(await makeUser()), active })
      const tokens: RefreshToken[] = []
      const useCase = new RefreshSessionUseCase({
        userRepository: makeRepository([user]),
        refreshTokenRepository: makeRefreshTokenRepository(tokens),
        issueTokens: makeIssueTokens(tokens)
      })
      return { user, tokens, useCase }
    }

    it("troca o refresh token por um novo par e revoga o token usado (rotação)", async () => {
      const { user, tokens, useCase } = await setup()
      const token = seedRefreshToken(tokens, user.id)

      const result = await useCase.execute(new RefreshTokenDTO({ refreshToken: token }))

      assert.equal(result.accessToken, `token-${user.id}`)
      assert.notEqual(result.refreshToken, token)
      assert.equal(tokens.length, 2)
      assert.equal(tokens[0]?.isRevoked, true)
      assert.equal(tokens[1]?.tokenHash, RefreshToken.hash(result.refreshToken))
      assert.equal(tokens[1]?.isRevoked, false)
    })

    it("lança InvalidRefreshTokenError se o token não existe", async () => {
      const { useCase } = await setup()

      await assert.rejects(
        useCase.execute(new RefreshTokenDTO({ refreshToken: "desconhecido" })),
        InvalidRefreshTokenError
      )
    })

    it("lança InvalidRefreshTokenError se o token expirou e não emite outro", async () => {
      const { user, tokens, useCase } = await setup()
      const token = seedRefreshToken(tokens, user.id, { expiresAt: new Date(Date.now() - 1000) })

      await assert.rejects(useCase.execute(new RefreshTokenDTO({ refreshToken: token })), InvalidRefreshTokenError)
      assert.equal(tokens.length, 1)
    })

    it("ao reusar um token já rotacionado, revoga todas as sessões do usuário", async () => {
      const { user, tokens, useCase } = await setup()
      const token = seedRefreshToken(tokens, user.id)
      const otherSession = seedRefreshToken(tokens, user.id)
      const { refreshToken: rotated } = await useCase.execute(new RefreshTokenDTO({ refreshToken: token }))

      await assert.rejects(useCase.execute(new RefreshTokenDTO({ refreshToken: token })), InvalidRefreshTokenError)

      assert.ok(tokens.every((stored) => stored.isRevoked))
      for (const revoked of [rotated, otherSession]) {
        await assert.rejects(useCase.execute(new RefreshTokenDTO({ refreshToken: revoked })), InvalidRefreshTokenError)
      }
    })

    it("não afeta as sessões de outros usuários ao detectar reuso", async () => {
      const { user, tokens, useCase } = await setup()
      const token = seedRefreshToken(tokens, user.id, { revokedAt: new Date() })
      seedRefreshToken(tokens, "usr_outro")

      await assert.rejects(useCase.execute(new RefreshTokenDTO({ refreshToken: token })), InvalidRefreshTokenError)

      assert.equal(tokens.find((stored) => stored.userId === "usr_outro")?.isRevoked, false)
    })

    it("lança InvalidRefreshTokenError se o usuário está inativo", async () => {
      const { user, tokens, useCase } = await setup({ active: false })
      const token = seedRefreshToken(tokens, user.id)

      await assert.rejects(useCase.execute(new RefreshTokenDTO({ refreshToken: token })), InvalidRefreshTokenError)
      assert.equal(tokens.length, 1)
    })

    it("lança InvalidRefreshTokenError se o usuário não existe mais", async () => {
      const { tokens, useCase } = await setup()
      const token = seedRefreshToken(tokens, "usr_removido")

      await assert.rejects(useCase.execute(new RefreshTokenDTO({ refreshToken: token })), InvalidRefreshTokenError)
    })
  })

  describe("SignOutUseCase", () => {
    it("revoga o refresh token informado", async () => {
      const tokens: RefreshToken[] = []
      const token = seedRefreshToken(tokens, "usr_1")
      seedRefreshToken(tokens, "usr_1")

      await new SignOutUseCase(makeRefreshTokenRepository(tokens)).execute(new RefreshTokenDTO({ refreshToken: token }))

      assert.equal(tokens[0]?.isRevoked, true)
      assert.equal(tokens[1]?.isRevoked, false)
    })

    it("é idempotente para token desconhecido ou já revogado", async () => {
      const tokens: RefreshToken[] = []
      const token = seedRefreshToken(tokens, "usr_1", { revokedAt: new Date() })
      const useCase = new SignOutUseCase(makeRefreshTokenRepository(tokens))

      await useCase.execute(new RefreshTokenDTO({ refreshToken: token }))
      await useCase.execute(new RefreshTokenDTO({ refreshToken: "desconhecido" }))
    })
  })

  describe("AuthenticateUseCase", () => {
    it("devolve o usuário dono de um token válido, sem o hash da senha", async () => {
      const user = await makeUser()
      const useCase = new AuthenticateUseCase({ userRepository: makeRepository([user]), verifyToken: fakeVerifyToken })

      const result = await useCase.execute(new AuthenticateDTO({ accessToken: `token-${user.id}` }))

      assert.ok(result instanceof ReturnUserDTO)
      assert.deepEqual(result, ReturnUserDTO.fromEntity(user))
      assert.ok(!("password" in result))
    })

    it("lança InvalidAccessTokenError se o token não é válido", async () => {
      const user = await makeUser()
      const useCase = new AuthenticateUseCase({ userRepository: makeRepository([user]), verifyToken: fakeVerifyToken })

      await assert.rejects(
        useCase.execute(new AuthenticateDTO({ accessToken: "qualquer-coisa" })),
        InvalidAccessTokenError
      )
    })

    it("lança InvalidAccessTokenError se o usuário do token não existe mais", async () => {
      const useCase = new AuthenticateUseCase({ userRepository: makeRepository(), verifyToken: fakeVerifyToken })

      await assert.rejects(
        useCase.execute(new AuthenticateDTO({ accessToken: "token-usr_removido" })),
        InvalidAccessTokenError
      )
    })

    it("lança InvalidAccessTokenError se o usuário do token está inativo", async () => {
      const user = new User({ ...(await makeUser()), active: false })
      const useCase = new AuthenticateUseCase({ userRepository: makeRepository([user]), verifyToken: fakeVerifyToken })

      await assert.rejects(
        useCase.execute(new AuthenticateDTO({ accessToken: `token-${user.id}` })),
        InvalidAccessTokenError
      )
    })
  })
})

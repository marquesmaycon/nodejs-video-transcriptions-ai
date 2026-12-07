import assert from "node:assert/strict"
import { describe, it } from "node:test"

import bcrypt from "bcrypt"

import { AuthenticateUseCase } from "#/modules/users/application/authenticate.use-case.ts"
import { AuthenticateDTO } from "#/modules/users/application/dto/authenticate.dto.ts"
import { RefreshTokenDTO } from "#/modules/users/application/dto/refresh-token.dto.ts"
import { ReturnTokenDTO } from "#/modules/users/application/dto/return-token.dto.ts"
import { ReturnUserDTO } from "#/modules/users/application/dto/return-user.dto.ts"
import { SignInDTO } from "#/modules/users/application/dto/sign-in.dto.ts"
import { SignUpDTO } from "#/modules/users/application/dto/sign-up.dto.ts"
import {
  EmailAlreadyInUseError,
  InvalidAccessTokenError,
  InvalidCredentialsError,
  InvalidRefreshTokenError
} from "#/modules/users/application/exceptions.ts"
import type { TokenGenerator, TokenPayload } from "#/modules/users/application/ports/token-generator.ts"
import type { TokenVerifier } from "#/modules/users/application/ports/token-verifier.ts"
import { RefreshSessionUseCase } from "#/modules/users/application/refresh-session.use-case.ts"
import { SignInUseCase } from "#/modules/users/application/sign-in.use-case.ts"
import { SignOutUseCase } from "#/modules/users/application/sign-out.use-case.ts"
import { SignUpUseCase } from "#/modules/users/application/sign-up.use-case.ts"
import { Session } from "#/modules/users/domain/session.ts"
import { User } from "#/modules/users/domain/user.ts"
import type { UserRepository } from "#/modules/users/infrastructure/storage/repository.ts"
import type { SessionRepository } from "#/modules/users/infrastructure/storage/session.repository.ts"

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

/** Repositório em memória, uma sessão por usuário; `sessions` é mutado para o teste inspecionar o estado. */
function makeSessionRepository(sessions = new Map<string, Session>()): SessionRepository {
  const findByHash = (hash: string) => [...sessions.values()].find((session) => session.refreshTokenHash === hash)
  return {
    save: async (session) => {
      sessions.set(session.userId, session)
    },
    findByUserId: async (userId) => sessions.get(userId) ?? null,
    findByRefreshTokenHash: async (hash) => findByHash(hash) ?? null,
    rotate: async (session, previousHash) => {
      if (sessions.get(session.userId)?.refreshTokenHash !== previousHash) return false
      sessions.set(session.userId, session)
      return true
    },
    deleteByRefreshTokenHash: async (hash) => {
      const session = findByHash(hash)
      if (session) sessions.delete(session.userId)
    }
  }
}

/** Abre uma sessão do usuário em `sessions`; devolve a sessão e o refresh token em texto puro. */
function seedSession(sessions: Map<string, Session>, userId: string, overrides: Partial<Session> = {}) {
  const { session, refreshToken } = Session.start({ userId, expiresInDays: 7 })
  const stored = new Session({ ...session, ...overrides })
  sessions.set(userId, stored)
  return { session: stored, refreshToken }
}

/** Gera tokens no formato `token:<userId>:<jti>`, sem assinatura. */
function makeTokenGenerator(calls: TokenPayload[] = []): TokenGenerator {
  return (payload) => {
    calls.push(payload)
    return `token:${payload.userId}:${payload.jti}`
  }
}

/** Aceita apenas tokens no formato de `makeTokenGenerator`. */
const fakeVerifyToken: TokenVerifier = (token) => {
  const [prefix, userId, jti] = token.split(":")
  return prefix === "token" && userId && jti ? { userId, jti } : null
}

const signUpInput = {
  firstName: "Maria",
  lastName: "Silva",
  email: "maria.silva@example.com",
  password: "s3nh4-f0rt3"
}

async function makeUser({ password = "s3nh4-f0rt3", active = true } = {}): Promise<User> {
  const user = User.create({ ...signUpInput, password: await bcrypt.hash(password, 4) })
  return new User({ ...user, active })
}

function makeSessionDeps(users: User[], sessions: Map<string, Session>, calls: TokenPayload[] = []) {
  return {
    userRepository: makeRepository(users),
    sessionRepository: makeSessionRepository(sessions),
    generateToken: makeTokenGenerator(calls),
    sessionExpiresInDays: 7
  }
}

describe("users use cases", () => {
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
    it("abre uma sessão e devolve o token de acesso com o jti dela e o refresh token", async () => {
      const user = await makeUser()
      const sessions = new Map<string, Session>()
      const calls: TokenPayload[] = []
      const useCase = new SignInUseCase(makeSessionDeps([user], sessions, calls))

      const result = await useCase.execute(new SignInDTO({ email: user.email, password: "s3nh4-f0rt3" }))

      const session = sessions.get(user.id)
      assert.ok(result instanceof ReturnTokenDTO)
      assert.equal(result.accessToken, `token:${user.id}:${session?.jti}`)
      assert.equal(session?.refreshTokenHash, Session.hashRefreshToken(result.refreshToken))
      assert.deepEqual(calls, [{ userId: user.id, jti: session?.jti }])
    })

    it("substitui a sessão anterior do usuário (sessão única)", async () => {
      const user = await makeUser()
      const sessions = new Map<string, Session>()
      const { session: previous } = seedSession(sessions, user.id)
      const useCase = new SignInUseCase(makeSessionDeps([user], sessions))

      await useCase.execute(new SignInDTO({ email: user.email, password: "s3nh4-f0rt3" }))

      assert.equal(sessions.size, 1)
      assert.notEqual(sessions.get(user.id)?.jti, previous.jti)
      assert.notEqual(sessions.get(user.id)?.refreshTokenHash, previous.refreshTokenHash)
    })

    it("lança InvalidCredentialsError se a senha não confere e não mexe na sessão", async () => {
      const user = await makeUser()
      const sessions = new Map<string, Session>()
      const { session: previous } = seedSession(sessions, user.id)
      const calls: TokenPayload[] = []
      const useCase = new SignInUseCase(makeSessionDeps([user], sessions, calls))

      await assert.rejects(
        useCase.execute(new SignInDTO({ email: user.email, password: "senha-errada" })),
        InvalidCredentialsError
      )
      assert.equal(calls.length, 0)
      assert.equal(sessions.get(user.id), previous)
    })

    it("lança InvalidCredentialsError se o e-mail não existe", async () => {
      const useCase = new SignInUseCase(makeSessionDeps([], new Map()))

      await assert.rejects(
        useCase.execute(new SignInDTO({ email: "ninguem@example.com", password: "s3nh4-f0rt3" })),
        InvalidCredentialsError
      )
    })
  })

  describe("RefreshSessionUseCase", () => {
    async function setup({ active = true } = {}) {
      const user = await makeUser({ active })
      const sessions = new Map<string, Session>()
      const useCase = new RefreshSessionUseCase(makeSessionDeps([user], sessions))
      return { user, sessions, useCase }
    }

    it("rotaciona a sessão: novo jti e novo refresh token", async () => {
      const { user, sessions, useCase } = await setup()
      const { session: previous, refreshToken } = seedSession(sessions, user.id)

      const result = await useCase.execute(new RefreshTokenDTO({ refreshToken }))

      const current = sessions.get(user.id)
      assert.notEqual(current?.jti, previous.jti)
      assert.equal(result.accessToken, `token:${user.id}:${current?.jti}`)
      assert.notEqual(result.refreshToken, refreshToken)
      assert.equal(current?.refreshTokenHash, Session.hashRefreshToken(result.refreshToken))
    })

    it("não aceita o mesmo refresh token duas vezes", async () => {
      const { user, sessions, useCase } = await setup()
      const { refreshToken } = seedSession(sessions, user.id)
      await useCase.execute(new RefreshTokenDTO({ refreshToken }))

      await assert.rejects(useCase.execute(new RefreshTokenDTO({ refreshToken })), InvalidRefreshTokenError)
    })

    it("lança InvalidRefreshTokenError se o token não pertence a nenhuma sessão", async () => {
      const { useCase } = await setup()

      await assert.rejects(
        useCase.execute(new RefreshTokenDTO({ refreshToken: "desconhecido" })),
        InvalidRefreshTokenError
      )
    })

    it("lança InvalidRefreshTokenError se a sessão expirou e não a renova", async () => {
      const { user, sessions, useCase } = await setup()
      const { session, refreshToken } = seedSession(sessions, user.id, { expiresAt: new Date(Date.now() - 1000) })

      await assert.rejects(useCase.execute(new RefreshTokenDTO({ refreshToken })), InvalidRefreshTokenError)
      assert.equal(sessions.get(user.id), session)
    })

    it("lança InvalidRefreshTokenError se o usuário está inativo", async () => {
      const { user, sessions, useCase } = await setup({ active: false })
      const { session, refreshToken } = seedSession(sessions, user.id)

      await assert.rejects(useCase.execute(new RefreshTokenDTO({ refreshToken })), InvalidRefreshTokenError)
      assert.equal(sessions.get(user.id), session)
    })

    it("lança InvalidRefreshTokenError se o usuário não existe mais", async () => {
      const { sessions, useCase } = await setup()
      const { refreshToken } = seedSession(sessions, "usr_removido")

      await assert.rejects(useCase.execute(new RefreshTokenDTO({ refreshToken })), InvalidRefreshTokenError)
    })

    it("lança InvalidRefreshTokenError se outra renovação trocou a sessão antes", async () => {
      const user = await makeUser()
      const sessions = new Map<string, Session>()
      const { refreshToken } = seedSession(sessions, user.id)
      const sessionRepository = makeSessionRepository(sessions)
      const useCase = new RefreshSessionUseCase({
        ...makeSessionDeps([user], sessions),
        // Simula a corrida: a sessão é encontrada, mas já foi rotacionada quando o UPDATE chega
        sessionRepository: { ...sessionRepository, rotate: async () => false }
      })

      await assert.rejects(useCase.execute(new RefreshTokenDTO({ refreshToken })), InvalidRefreshTokenError)
    })
  })

  describe("SignOutUseCase", () => {
    it("encerra a sessão dona do refresh token", async () => {
      const sessions = new Map<string, Session>()
      const { refreshToken } = seedSession(sessions, "usr_1")
      seedSession(sessions, "usr_2")

      await new SignOutUseCase(makeSessionRepository(sessions)).execute(new RefreshTokenDTO({ refreshToken }))

      assert.deepEqual([...sessions.keys()], ["usr_2"])
    })

    it("é idempotente para refresh token desconhecido", async () => {
      const sessions = new Map<string, Session>()
      seedSession(sessions, "usr_1")

      await new SignOutUseCase(makeSessionRepository(sessions)).execute(
        new RefreshTokenDTO({ refreshToken: "desconhecido" })
      )

      assert.equal(sessions.size, 1)
    })
  })

  describe("AuthenticateUseCase", () => {
    async function setup({ active = true } = {}) {
      const user = await makeUser({ active })
      const sessions = new Map<string, Session>()
      const useCase = new AuthenticateUseCase({
        userRepository: makeRepository([user]),
        sessionRepository: makeSessionRepository(sessions),
        verifyToken: fakeVerifyToken
      })
      return { user, sessions, useCase }
    }

    it("devolve o usuário dono do token da sessão ativa, sem o hash da senha", async () => {
      const { user, sessions, useCase } = await setup()
      const { session } = seedSession(sessions, user.id)

      const result = await useCase.execute(new AuthenticateDTO({ accessToken: `token:${user.id}:${session.jti}` }))

      assert.ok(result instanceof ReturnUserDTO)
      assert.deepEqual(result, ReturnUserDTO.fromEntity(user))
      assert.ok(!("password" in result))
    })

    it("lança InvalidAccessTokenError se o token não é válido", async () => {
      const { user, sessions, useCase } = await setup()
      seedSession(sessions, user.id)

      await assert.rejects(
        useCase.execute(new AuthenticateDTO({ accessToken: "qualquer-coisa" })),
        InvalidAccessTokenError
      )
    })

    it("lança InvalidAccessTokenError se o usuário não tem sessão ativa", async () => {
      const { user, useCase } = await setup()

      await assert.rejects(
        useCase.execute(new AuthenticateDTO({ accessToken: `token:${user.id}:jti_qualquer` })),
        InvalidAccessTokenError
      )
    })

    it("lança InvalidAccessTokenError se o jti não é o da sessão atual (token anterior)", async () => {
      const { user, sessions, useCase } = await setup()
      const { session } = seedSession(sessions, user.id)
      sessions.set(user.id, session.rotate(7).session)

      await assert.rejects(
        useCase.execute(new AuthenticateDTO({ accessToken: `token:${user.id}:${session.jti}` })),
        InvalidAccessTokenError
      )
    })

    it("lança InvalidAccessTokenError se a sessão expirou", async () => {
      const { user, sessions, useCase } = await setup()
      const { session } = seedSession(sessions, user.id, { expiresAt: new Date(Date.now() - 1000) })

      await assert.rejects(
        useCase.execute(new AuthenticateDTO({ accessToken: `token:${user.id}:${session.jti}` })),
        InvalidAccessTokenError
      )
    })

    it("lança InvalidAccessTokenError se o jti pertence à sessão de outro usuário", async () => {
      const { user, sessions, useCase } = await setup()
      seedSession(sessions, user.id)
      const { session: other } = seedSession(sessions, "usr_outro")

      await assert.rejects(
        useCase.execute(new AuthenticateDTO({ accessToken: `token:${user.id}:${other.jti}` })),
        InvalidAccessTokenError
      )
    })

    it("lança InvalidAccessTokenError se o usuário do token não existe mais", async () => {
      const { sessions, useCase } = await setup()
      const { session } = seedSession(sessions, "usr_removido")

      await assert.rejects(
        useCase.execute(new AuthenticateDTO({ accessToken: `token:usr_removido:${session.jti}` })),
        InvalidAccessTokenError
      )
    })

    it("lança InvalidAccessTokenError se o usuário do token está inativo", async () => {
      const { user, sessions, useCase } = await setup({ active: false })
      const { session } = seedSession(sessions, user.id)

      await assert.rejects(
        useCase.execute(new AuthenticateDTO({ accessToken: `token:${user.id}:${session.jti}` })),
        InvalidAccessTokenError
      )
    })
  })
})

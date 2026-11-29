import { buildApp } from "../../src/app.ts"

export type TestApp = Awaited<ReturnType<typeof buildApp>>

export async function createTestApp(): Promise<TestApp> {
  const app = await buildApp({ logger: false })
  await app.ready()
  return app
}

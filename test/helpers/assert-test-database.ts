/**
 * Garante que os testes nunca rodem contra um banco que não seja de teste,
 * já que eles truncam tabelas.
 */
export function assertTestDatabase(databaseUrl: string | undefined): URL {
  if (!databaseUrl) {
    throw new Error("DATABASE_URL não definida. Rode os testes via `npm run test:*` (carrega o .env.test).")
  }

  const url = new URL(databaseUrl)
  if (!url.pathname.endsWith("_test")) {
    throw new Error(`Banco "${url.pathname.slice(1)}" não parece ser de teste (o nome deve terminar com "_test").`)
  }

  return url
}

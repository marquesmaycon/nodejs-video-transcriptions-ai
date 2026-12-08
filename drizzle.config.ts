// Este arquivo fica fora do "include" do tsconfig (restrito a src/), então o editor o checa num projeto
// inferido, que no TypeScript 7 não carrega nenhum @types por padrão: a referência traz os tipos do Node
/// <reference types="node" />

import "dotenv/config"

import { defineConfig } from "drizzle-kit"
import { z } from "zod"

// Só a URL do banco: o drizzle-kit não precisa (nem deve exigir) os segredos da aplicação,
// o que permite rodar as migrations no CD apenas com DATABASE_URL
const databaseUrl = z.url().parse(process.env.DATABASE_URL)

export default defineConfig({
  dialect: "postgresql",
  // Cada vertical declara as próprias tabelas: o glob as junta sem um arquivo central que conheça as verticais
  schema: "./src/modules/*/infrastructure/storage/tables.ts",
  out: "./drizzle",
  dbCredentials: {
    url: databaseUrl
  }
})

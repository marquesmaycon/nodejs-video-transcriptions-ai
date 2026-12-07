// Ponto único com todas as tabelas do banco, usado pelo drizzle-kit.
// Imports relativos (e não `#/`): o drizzle-kit carrega este arquivo sem a condição `development`.
export * from "../../modules/chapters/infrastructure/storage/tables.ts"
export * from "../../modules/transcriptions/infrastructure/storage/tables.ts"
export * from "../../modules/users/infrastructure/storage/tables.ts"
export * from "../../modules/videos/infrastructure/storage/tables.ts"

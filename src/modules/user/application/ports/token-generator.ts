/** Dados do usuário autenticado que vão no token de acesso. */
export type TokenPayload = {
  userId: string
}

/** Gera o token de acesso assinado de um usuário autenticado. */
export type TokenGenerator = (payload: TokenPayload) => string

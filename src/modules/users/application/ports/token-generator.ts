/** Dados que vão no token de acesso: o usuário autenticado e o id do token (`jti`) da sessão atual. */
export type TokenPayload = {
  userId: string
  jti: string
}

/** Gera o token de acesso assinado de um usuário autenticado. */
export type TokenGenerator = (payload: TokenPayload) => string

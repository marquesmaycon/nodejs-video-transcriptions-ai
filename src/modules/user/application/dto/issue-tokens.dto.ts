/** Entrada de `IssueTokensUseCase`: o usuário já autenticado que recebe a sessão. */
export class IssueTokensDTO {
  readonly userId: string

  constructor({ userId }: IssueTokensDTO) {
    this.userId = userId
  }
}

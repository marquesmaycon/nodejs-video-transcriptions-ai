/** Entrada de `CreateVideoUseCase`. */
export class CreateVideoDTO {
  readonly url: string

  constructor({ url }: { url: string }) {
    this.url = url
  }
}

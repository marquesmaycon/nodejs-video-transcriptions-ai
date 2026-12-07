/** Entrada de `CreateVideoUseCase`. */
export class CreateVideoDTO {
  readonly url: string

  constructor({ url }: CreateVideoDTO) {
    this.url = url
  }
}

/** Entrada de `CreateVideoChaptersUseCase`. */
export class CreateVideoChaptersDTO {
  readonly videoId: string

  constructor({ videoId }: CreateVideoChaptersDTO) {
    this.videoId = videoId
  }
}

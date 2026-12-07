/** Entrada de `ListVideoChaptersUseCase`. */
export class ListVideoChaptersDTO {
  readonly videoId: string

  constructor({ videoId }: ListVideoChaptersDTO) {
    this.videoId = videoId
  }
}

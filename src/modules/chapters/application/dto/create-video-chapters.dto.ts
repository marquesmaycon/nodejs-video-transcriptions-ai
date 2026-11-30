/** Entrada de `CreateVideoChaptersUseCase`. */
export class CreateVideoChaptersDTO {
  readonly videoId: string

  constructor({ videoId }: { videoId: string }) {
    this.videoId = videoId
  }
}

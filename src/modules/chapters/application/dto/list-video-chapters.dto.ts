/** Entrada de `ListVideoChaptersUseCase`. */
export class ListVideoChaptersDTO {
  readonly videoId: string

  constructor({ videoId }: { videoId: string }) {
    this.videoId = videoId
  }
}

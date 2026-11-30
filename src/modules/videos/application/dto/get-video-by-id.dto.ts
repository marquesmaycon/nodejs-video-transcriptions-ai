/** Entrada de `GetVideoByIdUseCase`. */
export class GetVideoByIdDTO {
  readonly videoId: string

  constructor({ videoId }: { videoId: string }) {
    this.videoId = videoId
  }
}

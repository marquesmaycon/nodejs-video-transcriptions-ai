/** Entrada de `GetVideoByIdUseCase`. */
export class GetVideoByIdDTO {
  readonly videoId: string

  constructor({ videoId }: GetVideoByIdDTO) {
    this.videoId = videoId
  }
}

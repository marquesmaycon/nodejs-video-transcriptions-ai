/** Entrada de `DeleteVideoChaptersUseCase`. */
export class DeleteVideoChaptersDTO {
  readonly videoId: string

  constructor({ videoId }: { videoId: string }) {
    this.videoId = videoId
  }
}

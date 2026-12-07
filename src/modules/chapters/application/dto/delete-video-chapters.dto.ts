/** Entrada de `DeleteVideoChaptersUseCase`. */
export class DeleteVideoChaptersDTO {
  readonly videoId: string

  constructor({ videoId }: DeleteVideoChaptersDTO) {
    this.videoId = videoId
  }
}

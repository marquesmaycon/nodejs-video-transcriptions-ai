/** Entrada de `DeleteVideoTranscriptionUseCase`. */
export class DeleteVideoTranscriptionDTO {
  readonly videoId: string

  constructor({ videoId }: DeleteVideoTranscriptionDTO) {
    this.videoId = videoId
  }
}

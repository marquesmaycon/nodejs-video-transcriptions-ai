/** Entrada de `DeleteVideoTranscriptionUseCase`. */
export class DeleteVideoTranscriptionDTO {
  readonly videoId: string

  constructor({ videoId }: { videoId: string }) {
    this.videoId = videoId
  }
}

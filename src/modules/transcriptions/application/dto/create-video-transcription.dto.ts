/** Entrada de `CreateVideoTranscriptionUseCase`. */
export class CreateVideoTranscriptionDTO {
  readonly videoId: string

  constructor({ videoId }: { videoId: string }) {
    this.videoId = videoId
  }
}

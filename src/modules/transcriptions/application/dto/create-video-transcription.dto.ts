/** Entrada de `CreateVideoTranscriptionUseCase`. */
export class CreateVideoTranscriptionDTO {
  readonly videoId: string

  constructor({ videoId }: CreateVideoTranscriptionDTO) {
    this.videoId = videoId
  }
}

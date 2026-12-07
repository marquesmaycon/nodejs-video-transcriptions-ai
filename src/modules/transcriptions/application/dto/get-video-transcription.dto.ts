/** Entrada de `GetVideoTranscriptionUseCase`. */
export class GetVideoTranscriptionDTO {
  readonly videoId: string

  constructor({ videoId }: GetVideoTranscriptionDTO) {
    this.videoId = videoId
  }
}

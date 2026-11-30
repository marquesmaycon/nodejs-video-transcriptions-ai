/** Entrada de `GetVideoTranscriptionUseCase`. */
export class GetVideoTranscriptionDTO {
  readonly videoId: string

  constructor({ videoId }: { videoId: string }) {
    this.videoId = videoId
  }
}

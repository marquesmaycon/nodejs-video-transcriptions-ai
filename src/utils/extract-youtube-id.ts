const YOUTUBE_ID_REGEX =
  /(?:youtube\.com\/watch\?(?:.*&)?v=|youtu\.be\/|youtube\.com\/(?:embed|shorts|live)\/)([^?#&/]+)/

export function extractYoutubeId(url: string): string {
  const match = url.match(YOUTUBE_ID_REGEX)

  return match?.[1] ?? ""
}

export interface Transcription {
  id: string;
  content: string;
  youtube_url: string;
  youtube_id: string;
  created_at: Date;
  updated_at: Date;
}

export const transcriptions: Transcription[] = [];

export interface ContentSource {
  provider?: string;
  sentence_id?: number;
  author?: string;
  license?: string;
  url?: string;
  is_direct?: boolean;
}

export interface Exercise {
  id: string;
  lesson_id: string;
  sentence_ja: string;
  reading_kana: string;
  romaji: string;
  translation: string;
  reference_audio_key?: string;
  source?: ContentSource;
  translation_source?: ContentSource;
  reading_source?: string;
  reading_author?: string;
  reading_reviewed?: boolean;
}

export interface ExerciseQuery {
  page: number;
  pageSize: number;
  search?: string;
}

export interface ExerciseListResponse {
  data: Exercise[];
  meta: {
    page: number;
    page_size: number;
    total: number;
    total_pages: number;
  };
}

export interface ExerciseResponse {
  data: Exercise;
}
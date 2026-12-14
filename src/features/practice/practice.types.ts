import type { Exercise } from "../exercises/exercise.types";

export interface PracticeSession {
  id: string;
  user_id?: string | null;
  exercise_id: string;
  status: "in_progress" | "completed" | "abandoned";
  started_at: string;
  completed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface PronunciationScores {
  total?: number;
  accuracy?: number;
  fluency?: number;
  prosodic?: number;
  completeness?: number;
}

export interface PronunciationFeedback {
  provider?: string;
  score_scale?: string;
  engine_detail_score_scale?: string;
  score_interpretation?: string;
  scores?: PronunciationScores;
  limitations?: string[];
  audio_warnings?: unknown;
  engine_response?: Record<string, unknown>;
}

export interface SpeechAssessment {
  id: string;
  practice_session_id: string;
  exercise_id: string;
  status: "queued" | "processing" | "completed" | "failed";
  recognized_text?: string | null;
  pronunciation_score?: number | null;
  feedback?: PronunciationFeedback | null;
  submitted_at: string;
  processed_at?: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExerciseDetailResponse {
  data: Exercise;
}

export interface ExerciseListResponse {
  data: Exercise[];
  meta: {
    page: number;
    page_size: number;
  };
}
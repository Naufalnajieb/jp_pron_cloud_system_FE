export interface ProgressSummary {
  user_id: string;

  total_sessions: number;
  completed_sessions: number;

  total_assessments: number;
  completed_assessments: number;

  average_pronunciation_score?: number | null;
  highest_pronunciation_score?: number | null;

  last_practice_at?: string | null;
}

export interface ScoreHistoryItem {
  id: string;
  practice_session_id: string;
  exercise_id: string;

  recognized_text?: string | null;

  pronunciation_score: number;

  submitted_at: string;
  processed_at?: string | null;
}

export interface ScoreHistoryPage {
  items: ScoreHistoryItem[];
  limit: number;
  offset: number;
}
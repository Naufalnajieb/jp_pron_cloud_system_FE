export type JLPTLevel = "N5" | "N4" | "N3" | "N2" | "N1";

export interface UserProfile {
  user_id: string;
  display_name: string;
  jlpt_level: JLPTLevel;
  daily_goal_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface UpdateUserProfileInput {
  display_name: string;
  jlpt_level: JLPTLevel;
  daily_goal_minutes: number;
}
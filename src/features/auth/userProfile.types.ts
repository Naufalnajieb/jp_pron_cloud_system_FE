export interface UserProfile {
  user_id: string;
  display_name: string;
  daily_goal_minutes: number;
  created_at: string;
  updated_at: string;
}

export interface UpdateUserProfileInput {
  display_name: string;
  daily_goal_minutes: number;
}
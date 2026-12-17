import { api } from "../../services/api/http";

import type {
  UpdateUserProfileInput,
  UserProfile,
} from "./userProfile.types";

// Backend mengambil identitas pengguna dari Cognito sub.
export async function getMyProfile(
  signal?: AbortSignal,
): Promise<UserProfile> {
  const response = await api.profile.get<UserProfile>(
    "/api/v1/users/me",
    { signal },
  );

  return response.data;
}

export async function updateMyProfile(
  input: UpdateUserProfileInput,
): Promise<UserProfile> {
  const response = await api.profile.put<UserProfile>(
    "/api/v1/users/me",
    input,
  );

  return response.data;
}
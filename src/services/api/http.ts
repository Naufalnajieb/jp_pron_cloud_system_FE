import axios from "axios";

let accessToken: string | null = null;

// Token disimpan di memori, bukan localStorage.
export function setAccessToken(token: string | null) {
  accessToken = token;
}

export function getAccessToken() {
  return accessToken;
}

// Hanya untuk backend lokal dengan AUTH_ENABLED=false.
// Hapus nilainya pada environment production.
export const DEV_USER_ID =
  import.meta.env.VITE_DEV_USER_ID?.trim() || "";

function createApiClient(baseURL: string) {
  const client = axios.create({
    baseURL,
    timeout: 20000,
    headers: {
      Accept: "application/json",
    },
  });

  client.interceptors.request.use((config) => {
    if (accessToken) {
      config.headers.Authorization = `Bearer ${accessToken}`;
    }

    return config;
  });

  return client;
}

export const api = {
  learning: createApiClient(
    import.meta.env.VITE_LEARNING_API_URL || "http://localhost:8081",
  ),
  practice: createApiClient(
    import.meta.env.VITE_PRACTICE_API_URL || "http://localhost:8082",
  ),
  assessment: createApiClient(
    import.meta.env.VITE_ASSESSMENT_API_URL || "http://localhost:8083",
  ),
  progress: createApiClient(
    import.meta.env.VITE_PROGRESS_API_URL || "http://localhost:8084",
  ),
};
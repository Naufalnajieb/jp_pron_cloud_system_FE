import axios from "axios";

import {
  api,
  DEV_USER_ID,
  getAccessToken,
} from "../../services/api/http";

import type {
  ProgressSummary,
  ScoreHistoryPage,
} from "./progress.types";

interface APIErrorResponse {
  error?: string | {
    message?: string;
  };
}

// ID development harus diprioritaskan ketika disediakan.
// Backend lokal dengan AUTH_ENABLED=false tidak mengubah path "me"
// menjadi subject Cognito, walaupun frontend masih menyimpan access token.
function getProgressUserPath(): string {
  if (DEV_USER_ID) {
    return encodeURIComponent(DEV_USER_ID);
  }

  if (getAccessToken()) {
    return "me";
  }

  throw new Error(
    "VITE_DEV_USER_ID belum diisi. Gunakan ID pengguna development yang sama dengan backend.",
  );
}

// Mengambil ringkasan sesi dan skor pengguna dari Progress Service.
export async function getProgressSummary(
  signal?: AbortSignal,
): Promise<ProgressSummary> {
  const userPath = getProgressUserPath();

  const response = await api.progress.get<ProgressSummary>(
    `/api/v1/progress/${userPath}/summary`,
    { signal },
  );

  return response.data;
}

// Mengambil riwayat assessment yang telah selesai.
export async function getProgressHistory(
  limit = 20,
  offset = 0,
  signal?: AbortSignal,
): Promise<ScoreHistoryPage> {
  const userPath = getProgressUserPath();

  const response = await api.progress.get<ScoreHistoryPage>(
    `/api/v1/progress/${userPath}/history`,
    {
      params: { limit, offset },
      signal,
    },
  );

  return response.data;
}

// Menyediakan pesan error yang aman untuk ditampilkan pada halaman.
export function getProgressErrorMessage(
  error: unknown,
): string {
  if (axios.isAxiosError<APIErrorResponse>(error)) {
    if (!error.response) {
      return "Progress Service tidak dapat dihubungi. Pastikan backend port 8084 aktif.";
    }

    const apiError = error.response.data?.error;

    if (typeof apiError === "string") {
      return apiError;
    }

    if (apiError?.message) {
      return apiError.message;
    }

    if (error.response.status === 401) {
      return "Identitas pengguna belum tersedia. Periksa konfigurasi autentikasi.";
    }

    return `Progress Service memberikan respons HTTP ${error.response.status}.`;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Terjadi kesalahan saat mengambil data progres.";
}
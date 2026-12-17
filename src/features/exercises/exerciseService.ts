import axios from "axios";

import { api } from "../../services/api/http";

import type {
  Exercise,
  ExerciseListResponse,
  ExerciseQuery,
  ExerciseResponse,
} from "./exercise.types";

interface APIErrorResponse {
  error?: string | {
    message?: string;
  };
}

// Mengambil materi dengan filter level/topik dan pagination dari Learning Service.
export async function getExercises(
  query: ExerciseQuery,
  signal?: AbortSignal,
): Promise<ExerciseListResponse> {
  const response = await api.learning.get<ExerciseListResponse>(
    "/api/v1/exercises",
    {
      params: {
        page: query.page,
        page_size: query.pageSize,
        level: query.level || undefined,
        topic: query.topic || undefined,
      },
      signal,
    },
  );

  return response.data;
}

// Meminta satu kalimat acak untuk rekomendasi latihan.
export async function getRandomExercise(
  signal?: AbortSignal,
  level?: string,
  topic?: string,
): Promise<Exercise> {
  const response = await api.learning.get<ExerciseResponse>(
    "/api/v1/exercises/random",
    {
      params: {
        level: level || undefined,
        topic: topic || undefined,
      },
      signal,
    },
  );

  return response.data.data;
}

// Mengambil detail materi berdasarkan ID yang dipilih pengguna.
export async function getExerciseByID(
  id: string,
  signal?: AbortSignal,
): Promise<Exercise> {
  const response = await api.learning.get<ExerciseResponse>(
    `/api/v1/exercises/${encodeURIComponent(id)}`,
    { signal },
  );

  return response.data.data;
}

// Mengubah error HTTP menjadi pesan yang dapat dipahami pengguna.
export function getExerciseErrorMessage(
  error: unknown,
): string {
  if (axios.isAxiosError<APIErrorResponse>(error)) {
    if (!error.response) {
      return "Learning Service tidak dapat dihubungi. Pastikan backend aktif.";
    }

    const apiError = error.response.data?.error;

    if (typeof apiError === "string") {
      return apiError;
    }

    if (apiError?.message) {
      return apiError.message;
    }

    if (error.response.status === 404) {
      return "Materi tidak ditemukan atau belum tersedia.";
    }

    return `Learning Service memberikan respons HTTP ${error.response.status}.`;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Terjadi kesalahan saat mengambil materi.";
}
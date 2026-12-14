import axios from "axios";

import { api, DEV_USER_ID, getAccessToken } from "../../services/api/http";

import type {
  ExerciseDetailResponse,
  ExerciseListResponse,
  PracticeSession,
  SpeechAssessment,
} from "./practice.types";

import type { Exercise } from "../exercises/exercise.types";

// Mengambil daftar pilihan materi untuk Practice Studio.
export async function getPracticeExercises(): Promise<Exercise[]> {
  const response = await api.learning.get<ExerciseListResponse>(
    "/api/v1/exercises",
    {
      params: {
        page: 1,
        page_size: 50,
      },
    },
  );

  return response.data.data ?? [];
}

// Mengambil detail materi berdasarkan ID.
export async function getPracticeExercise(
  exerciseID: string,
): Promise<Exercise> {
  const response = await api.learning.get<ExerciseDetailResponse>(
    `/api/v1/exercises/${encodeURIComponent(exerciseID)}`,
  );

  return response.data.data;
}

// Membuat sesi latihan baru.
export async function createPracticeSession(
  exerciseID: string,
): Promise<PracticeSession> {
  const body: {
    exercise_id: string;
    user_id?: string;
  } = {
    exercise_id: exerciseID,
  };

  // Backend development memakai identitas lokal ketika Cognito belum aktif.
  if (!getAccessToken() && DEV_USER_ID) {
    body.user_id = DEV_USER_ID;
  }

  const response = await api.practice.post<PracticeSession>(
    "/api/v1/sessions",
    body,
  );

  return response.data;
}

// Mengirim rekaman audio untuk dinilai.
export async function uploadAssessment(
  sessionID: string,
  exerciseID: string,
  audioFile: File,
): Promise<SpeechAssessment> {
  const formData = new FormData();

  formData.append("practice_session_id", sessionID);
  formData.append("exercise_id", exerciseID);
  formData.append("audio", audioFile, audioFile.name);

  // Field ini diabaikan oleh backend ketika Cognito aktif.
  if (!getAccessToken() && DEV_USER_ID) {
    formData.append("user_id", DEV_USER_ID);
  }

  const response = await api.assessment.post<SpeechAssessment>(
    "/api/v1/assessments/upload",
    formData,
    {
      timeout: 60000,
    },
  );

  return response.data;
}

// Mengambil status assessment untuk polling.
export async function getAssessment(
  assessmentID: string,
): Promise<SpeechAssessment> {
  const response = await api.assessment.get<SpeechAssessment>(
    `/api/v1/assessments/${encodeURIComponent(assessmentID)}`,
    {
      params:
        !getAccessToken() && DEV_USER_ID
          ? { user_id: DEV_USER_ID }
          : undefined,
    },
  );

  return response.data;
}

// Menandai sesi selesai setelah penilaian mencapai status akhir.
export async function completePracticeSession(
  sessionID: string,
): Promise<PracticeSession> {
  const response = await api.practice.post<PracticeSession>(
    `/api/v1/sessions/${encodeURIComponent(sessionID)}/complete`,
  );

  return response.data;
}

export function getPracticeErrorMessage(error: unknown): string {
  if (axios.isAxiosError(error)) {
    const status = error.response?.status;
    const responseError = error.response?.data?.error;

    const serverMessage =
      typeof responseError === "string"
        ? responseError
        : responseError?.message;

    if (status === 401) {
      return "Sesi login diperlukan. Pastikan Cognito sudah terhubung.";
    }

    if (status === 404) {
      return serverMessage || "Sesi atau materi tidak ditemukan.";
    }

    if (status === 413) {
      return "Ukuran rekaman terlalu besar. Batas maksimal adalah 10 MB.";
    }

    if (status === 415) {
      return "Format audio tidak didukung oleh server.";
    }

    if (status === 409) {
      return "Sesi latihan tidak lagi dapat diproses.";
    }

    if (serverMessage) {
      return serverMessage;
    }

    if (!error.response) {
      return "Tidak dapat menghubungi backend. Pastikan service berjalan.";
    }

    return `Server memberikan respons HTTP ${status}.`;
  }

  if (error instanceof Error) {
    return error.message;
  }

  return "Terjadi kesalahan yang tidak diketahui.";
}
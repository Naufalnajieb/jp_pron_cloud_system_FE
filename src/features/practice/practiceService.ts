import axios from "axios";

import {
  api,
  DEV_USER_ID,
  getAccessToken,
} from "../../services/api/http";

import type {
  PracticeSession,
  SpeechAssessment,
} from "./practice.types";

interface APIErrorResponse {
  error?: string | { message?: string };
}

// Membuat sesi dan menyertakan ID development ketika Cognito belum aktif.
export async function createPracticeSession(
  exerciseID: string,
): Promise<PracticeSession> {
  const body: { exercise_id: string; user_id?: string } = {
    exercise_id: exerciseID,
  };

  if (DEV_USER_ID) {
    // Fallback untuk backend lokal ketika AUTH_ENABLED=false.
    // Jika Cognito aktif, backend tetap mengutamakan principal dari token.
    body.user_id = DEV_USER_ID;
  } else if (!getAccessToken()) {
    throw new Error(
      "VITE_DEV_USER_ID perlu diisi sebelum mencoba speaking tanpa autentikasi.",
    );
  }

  const response = await api.practice.post<PracticeSession>(
    "/api/v1/sessions",
    body,
  );

  return response.data;
}

// Mengirim WAV hasil perekaman ke Speech Assessment Service.
export async function uploadAssessment(
  sessionID: string,
  exerciseID: string,
  audioFile: File,
): Promise<SpeechAssessment> {
  const formData = new FormData();

  formData.append("practice_session_id", sessionID);
  formData.append("exercise_id", exerciseID);
  formData.append("audio", audioFile, audioFile.name);

  if (DEV_USER_ID) {
    // Selalu kirim fallback lokal; Cognito principal tetap diprioritaskan backend.
    formData.append("user_id", DEV_USER_ID);
  }

  const response = await api.assessment.post<SpeechAssessment>(
    "/api/v1/assessments/upload",
    formData,
    { timeout: 60_000 },
  );

  return response.data;
}

// Mengambil status assessment selama worker memproses audio.
export async function getAssessment(
  assessmentID: string,
  signal?: AbortSignal,
): Promise<SpeechAssessment> {
  const response = await api.assessment.get<SpeechAssessment>(
    `/api/v1/assessments/${encodeURIComponent(assessmentID)}`,
    {
      params: DEV_USER_ID ? { user_id: DEV_USER_ID } : undefined,
      signal,
    },
  );

  return response.data;
}

// Menutup sesi setelah hasil assessment selesai.
export async function completePracticeSession(
  sessionID: string,
): Promise<PracticeSession> {
  const response = await api.practice.post<PracticeSession>(
    `/api/v1/sessions/${encodeURIComponent(sessionID)}/complete`,
  );

  return response.data;
}

// Mengubah error API menjadi pesan yang dapat dipahami pengguna.
export function getPracticeErrorMessage(error: unknown): string {
  if (axios.isAxiosError<APIErrorResponse>(error)) {
    const status = error.response?.status;
    const serverError = error.response?.data?.error;

    const serverMessage = typeof serverError === "string"
      ? serverError
      : serverError?.message;

    if (status === 401) {
      return "Identitas pengguna tidak dikenali. Periksa konfigurasi autentikasi.";
    }

    if (status === 404) {
      return serverMessage || "Sesi atau materi latihan tidak ditemukan.";
    }

    if (status === 413) {
      return "Ukuran audio melewati batas 10 MB.";
    }

    if (status === 415) {
      return "Format audio belum didukung oleh server.";
    }

    if (status === 409) {
      return "Sesi latihan tidak dapat diproses kembali.";
    }

    if (serverMessage) return serverMessage;

    if (!error.response) {
      return "Backend tidak dapat dihubungi. Pastikan service berjalan.";
    }

    return `Server memberikan respons HTTP ${status}.`;
  }

  if (error instanceof Error) return error.message;
  return "Terjadi kesalahan saat mengirim rekaman.";
}
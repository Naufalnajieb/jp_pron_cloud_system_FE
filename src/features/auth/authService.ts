import {
  confirmResetPassword,
  confirmSignUp,
  fetchAuthSession,
  resetPassword,
  resendSignUpCode,
  signIn,
  signOut,
  signUp,
} from "aws-amplify/auth";

import { isCognitoConfigured } from "../../config/cognito";
import type { SignUpResult } from "./auth.types";

function ensureCognitoConfigured() {
  if (!isCognitoConfigured) {
    throw new Error(
      "Konfigurasi Amazon Cognito belum tersedia. Periksa file .env.local.",
    );
  }
}

// Mengubah error Cognito menjadi pesan yang mudah dipahami pengguna.
function handleAuthError(error: unknown): Error {
  const authError = error as {
    name?: string;
    message?: string;
  };

  const messages: Record<string, string> = {
    UsernameExistsException:
      "Email ini sudah terdaftar. Silakan masuk.",
    InvalidPasswordException:
      "Password belum memenuhi persyaratan keamanan.",
    InvalidParameterException:
      "Data yang dimasukkan belum valid.",
    CodeMismatchException:
      "Kode verifikasi tidak sesuai.",
    ExpiredCodeException:
      "Kode verifikasi sudah kedaluwarsa. Minta kode baru.",
    UserNotConfirmedException:
      "Email belum diverifikasi. Silakan masukkan kode verifikasi.",
    NotAuthorizedException:
      "Email atau password tidak benar.",
    LimitExceededException:
      "Terlalu banyak percobaan. Silakan coba kembali nanti.",
    TooManyRequestsException:
      "Permintaan terlalu banyak. Silakan tunggu sebentar.",
  };

  return new Error(
    messages[authError.name ?? ""] ??
      authError.message ??
      "Terjadi kesalahan autentikasi.",
  );
}

export async function registerWithEmail(
  name: string,
  email: string,
  password: string,
): Promise<SignUpResult> {
  ensureCognitoConfigured();

  try {
    const normalizedEmail = email.trim().toLowerCase();

    const result = await signUp({
      username: normalizedEmail,
      password,
      options: {
        userAttributes: {
          email: normalizedEmail,
          name: name.trim(),
        },
      },
    });

    return {
      email: normalizedEmail,
      confirmationRequired:
        result.nextStep.signUpStep === "CONFIRM_SIGN_UP",
      deliveryDestination:
        result.nextStep.signUpStep === "CONFIRM_SIGN_UP"
          ? result.nextStep.codeDeliveryDetails?.destination
          : undefined,
    };
  } catch (error) {
    throw handleAuthError(error);
  }
}

export async function confirmRegistration(
  email: string,
  confirmationCode: string,
): Promise<void> {
  ensureCognitoConfigured();

  try {
    const result = await confirmSignUp({
      username: email.trim().toLowerCase(),
      confirmationCode: confirmationCode.trim(),
    });

    if (result.nextStep.signUpStep !== "DONE") {
      throw new Error("Proses verifikasi belum selesai.");
    }
  } catch (error) {
    throw handleAuthError(error);
  }
}

export async function resendRegistrationCode(
  email: string,
): Promise<void> {
  ensureCognitoConfigured();

  try {
    await resendSignUpCode({
      username: email.trim().toLowerCase(),
    });
  } catch (error) {
    throw handleAuthError(error);
  }
}

export async function loginWithEmail(
  email: string,
  password: string,
): Promise<void> {
  ensureCognitoConfigured();

  try {
    const result = await signIn({
      username: email.trim().toLowerCase(),
      password,
    });

    if (result.nextStep.signInStep === "CONFIRM_SIGN_UP") {
      throw new Error(
        "Email belum diverifikasi. Silakan selesaikan verifikasi terlebih dahulu.",
      );
    }

    if (result.nextStep.signInStep !== "DONE") {
      throw new Error(
        `Proses login membutuhkan langkah tambahan: ${result.nextStep.signInStep}`,
      );
    }
  } catch (error) {
    throw handleAuthError(error);
  }
}

export async function requestPasswordReset(
  email: string,
): Promise<void> {
  ensureCognitoConfigured();

  try {
    await resetPassword({
      username: email.trim().toLowerCase(),
    });
  } catch (error) {
    throw handleAuthError(error);
  }
}

export async function completePasswordReset(
  email: string,
  confirmationCode: string,
  newPassword: string,
): Promise<void> {
  ensureCognitoConfigured();

  try {
    await confirmResetPassword({
      username: email.trim().toLowerCase(),
      confirmationCode: confirmationCode.trim(),
      newPassword,
    });
  } catch (error) {
    throw handleAuthError(error);
  }
}

// fetchAuthSession memungkinkan Amplify memperbarui token yang kedaluwarsa.
export async function getFreshAccessToken(): Promise<string | null> {
  ensureCognitoConfigured();

  const session = await fetchAuthSession();

  return session.tokens?.accessToken?.toString() ?? null;
}

export async function logoutFromCognito(): Promise<void> {
  ensureCognitoConfigured();
  await signOut();
}
import {
  configureCognito,
  isCognitoConfigured,
} from "../../config/cognito";

import type { SignUpResult } from "./auth.types";

// Type-only import agar AWS Amplify tidak masuk ke initial bundle.
type CognitoAuthModule = typeof import("aws-amplify/auth");

export interface CognitoIdentity {
  userId: string;
  username: string;
  email: string;
  name: string;
  givenName: string;
}

let authModulePromise: Promise<CognitoAuthModule> | null = null;

function ensureCognitoConfigured(): void {
  if (!isCognitoConfigured) {
    throw new Error(
      "Konfigurasi Amazon Cognito belum tersedia. Periksa file .env.",
    );
  }
}

async function loadCognitoAuth(): Promise<CognitoAuthModule> {
  ensureCognitoConfigured();

  await configureCognito();

  if (!authModulePromise) {
    authModulePromise = import("aws-amplify/auth").catch(
      (error: unknown) => {
        authModulePromise = null;
        throw error;
      },
    );
  }

  return authModulePromise;
}

// Mengubah error Cognito menjadi pesan yang mudah dipahami.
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

// REGISTER
export async function registerWithEmail(
  name: string,
  email: string,
  password: string,
): Promise<SignUpResult> {
  try {
    const auth = await loadCognitoAuth();

    const normalizedEmail = email.trim().toLowerCase();

    const result = await auth.signUp({
      username: normalizedEmail,
      password,
      options: {
        userAttributes: {
          email: normalizedEmail,
          name: name.trim(),
        },
      },
    });

    // TypeScript dapat mengenali tipe nextStep di dalam kondisi ini.
    if (result.nextStep.signUpStep === "CONFIRM_SIGN_UP") {
      return {
        email: normalizedEmail,
        confirmationRequired: true,
        deliveryDestination:
          result.nextStep.codeDeliveryDetails?.destination,
      };
    }

    return {
      email: normalizedEmail,
      confirmationRequired: false,
    };
  } catch (error) {
    throw handleAuthError(error);
  }
}

// VERIFY EMAIL
export async function confirmRegistration(
  email: string,
  confirmationCode: string,
): Promise<void> {
  try {
    const auth = await loadCognitoAuth();

    const result = await auth.confirmSignUp({
      username: email.trim().toLowerCase(),
      confirmationCode: confirmationCode.trim(),
    });

    if (result.nextStep.signUpStep !== "DONE") {
      throw new Error(
        "Proses verifikasi belum selesai.",
      );
    }
  } catch (error) {
    throw handleAuthError(error);
  }
}

// RESEND VERIFICATION CODE
export async function resendRegistrationCode(
  email: string,
): Promise<void> {
  try {
    const auth = await loadCognitoAuth();

    await auth.resendSignUpCode({
      username: email.trim().toLowerCase(),
    });
  } catch (error) {
    throw handleAuthError(error);
  }
}

// LOGIN
export async function loginWithEmail(
  email: string,
  password: string,
): Promise<void> {
  try {
    const auth = await loadCognitoAuth();

    const result = await auth.signIn({
      username: email.trim().toLowerCase(),
      password,
    });

    if (
      result.nextStep.signInStep === "CONFIRM_SIGN_UP"
    ) {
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

// FORGOT PASSWORD
export async function requestPasswordReset(
  email: string,
): Promise<void> {
  try {
    const auth = await loadCognitoAuth();

    await auth.resetPassword({
      username: email.trim().toLowerCase(),
    });
  } catch (error) {
    throw handleAuthError(error);
  }
}

// RESET PASSWORD
export async function completePasswordReset(
  email: string,
  confirmationCode: string,
  newPassword: string,
): Promise<void> {
  try {
    const auth = await loadCognitoAuth();

    await auth.confirmResetPassword({
      username: email.trim().toLowerCase(),
      confirmationCode: confirmationCode.trim(),
      newPassword,
    });
  } catch (error) {
    throw handleAuthError(error);
  }
}

// REFRESH ACCESS TOKEN
export async function getFreshAccessToken(): Promise<string | null> {
  const auth = await loadCognitoAuth();

  const session = await auth.fetchAuthSession();

  return session.tokens?.accessToken?.toString() ?? null;
}

// GET CURRENT USER IDENTITY
export async function getCurrentCognitoIdentity(): Promise<CognitoIdentity> {
  const auth = await loadCognitoAuth();

  const [user, attributes] = await Promise.all([
    auth.getCurrentUser(),
    auth.fetchUserAttributes(),
  ]);

  return {
    userId: user.userId,
    username: user.username,
    email: attributes.email ?? "",
    name: attributes.name ?? "",
    givenName: attributes.given_name ?? "",
  };
}

// LOGOUT
export async function logoutFromCognito(): Promise<void> {
  const auth = await loadCognitoAuth();

  await auth.signOut();
}
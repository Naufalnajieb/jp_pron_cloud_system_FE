import { Amplify } from "aws-amplify";

const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID?.trim();
const userPoolClientId = import.meta.env.VITE_COGNITO_APP_CLIENT_ID?.trim();

export const isCognitoConfigured = Boolean(
  userPoolId && userPoolClientId,
);

// Konfigurasi dijalankan hanya jika dua identitas Cognito tersedia.
if (userPoolId && userPoolClientId) {
  Amplify.configure({
    Auth: {
      Cognito: {
        userPoolId,
        userPoolClientId,
        loginWith: {
          email: true,
        },
      },
    },
  });
}
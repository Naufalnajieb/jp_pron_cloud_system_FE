const userPoolId = import.meta.env.VITE_COGNITO_USER_POOL_ID?.trim();
const userPoolClientId = import.meta.env.VITE_COGNITO_APP_CLIENT_ID?.trim();

export const isCognitoConfigured = Boolean(
  userPoolId && userPoolClientId,
);

let configurePromise: Promise<void> | null = null;

// Memuat AWS Amplify hanya saat autentikasi benar-benar dibutuhkan.
export async function configureCognito(): Promise<void> {
  if (!isCognitoConfigured || !userPoolId || !userPoolClientId) {
    throw new Error(
      "Konfigurasi Amazon Cognito belum tersedia. Periksa VITE_COGNITO_USER_POOL_ID dan VITE_COGNITO_APP_CLIENT_ID.",
    );
  }

  if (!configurePromise) {
    configurePromise = import("aws-amplify")
      .then(({ Amplify }) => {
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
      })
      .catch((error: unknown) => {
        configurePromise = null;
        throw error;
      });
  }

  await configurePromise;
}

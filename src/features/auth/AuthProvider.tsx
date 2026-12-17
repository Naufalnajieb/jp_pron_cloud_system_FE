import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { PropsWithChildren } from "react";

import { isCognitoConfigured } from "../../config/cognito";
import { setAccessToken } from "../../services/api/http";

import {
  getCurrentCognitoIdentity,
  getFreshAccessToken,
  logoutFromCognito,
} from "./authService";

import {
  getMyProfile,
  updateMyProfile,
} from "./userProfileService";

import type { AuthUser } from "./auth.types";

interface AuthContextValue {
  user: AuthUser | null;
  isLoading: boolean;
  isAuthenticated: boolean;
  refreshSession: () => Promise<boolean>;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: PropsWithChildren) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const refreshSession = useCallback(
    async (): Promise<boolean> => {
      if (!isCognitoConfigured) {
        setAccessToken(null);
        setUser(null);
        setIsLoading(false);
        return false;
      }

      try {
        const accessToken = await getFreshAccessToken();

        if (!accessToken) {
          setAccessToken(null);
          setUser(null);
          return false;
        }

        const identity = await getCurrentCognitoIdentity();

        setAccessToken(accessToken);

        const emailPrefix =
          identity.email.split("@")[0] || "Learner";

        const cognitoName =
          identity.name ||
          identity.givenName ||
          emailPrefix;

        let displayName = cognitoName;

        // Sinkronisasi profil pengguna dengan backend.
        // Kegagalan service profil tidak membatalkan login.
        try {
          const profile = await getMyProfile();

          const defaultNames = new Set([
            identity.username,
            emailPrefix,
            "Learner",
          ]);

          if (
            defaultNames.has(profile.display_name) &&
            cognitoName
          ) {
            const updatedProfile = await updateMyProfile({
              display_name: cognitoName,
              jlpt_level: profile.jlpt_level,
              daily_goal_minutes: profile.daily_goal_minutes,
            });

            displayName = updatedProfile.display_name;
          } else {
            displayName =
              profile.display_name || cognitoName;
          }
        } catch (profileError) {
          console.warn(
            "User Profile Service belum dapat diakses:",
            profileError,
          );
        }

        setUser({
          sub: identity.userId,
          email: identity.email,
          name: displayName,
        });

        return true;
      } catch (error) {
        console.error("Gagal memulihkan sesi Cognito:", error);

        setAccessToken(null);
        setUser(null);

        return false;
      } finally {
        setIsLoading(false);
      }
    },
    [],
  );

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const logout = useCallback(async (): Promise<void> => {
    try {
      await logoutFromCognito();
    } finally {
      setAccessToken(null);
      setUser(null);
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      isLoading,
      isAuthenticated: Boolean(user),
      refreshSession,
      logout,
    }),
    [
      user,
      isLoading,
      refreshSession,
      logout,
    ],
  );

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error(
      "useAuth harus digunakan di dalam AuthProvider.",
    );
  }

  return context;
}
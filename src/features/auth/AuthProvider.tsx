import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

import type { PropsWithChildren } from "react";

import {
  fetchUserAttributes,
  getCurrentUser,
} from "aws-amplify/auth";

import { isCognitoConfigured } from "../../config/cognito";
import { setAccessToken } from "../../services/api/http";

import { getFreshAccessToken, logoutFromCognito } from "./authService";
import { getMyProfile, updateMyProfile } from "./userProfileService";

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

  // Memulihkan sesi Cognito ketika aplikasi pertama kali dibuka.
  const refreshSession = useCallback(async (): Promise<boolean> => {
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

      const [cognitoUser, attributes] = await Promise.all([
        getCurrentUser(),
        fetchUserAttributes(),
      ]);

      setAccessToken(accessToken);

      const cognitoName =
        attributes.name ??
        attributes.given_name ??
        attributes.email?.split("@")[0] ??
        "Learner";

      let displayName = cognitoName;

      // Sinkronisasi profil tidak membatalkan login jika service belum aktif.
      try {
        const profile = await getMyProfile();

        const defaultNames = new Set([
          cognitoUser.username,
          attributes.email?.split("@")[0] ?? "Learner",
        ]);

        // Nama Cognito mengisi profil baru/default, bukan menimpa pilihan pengguna.
        if (defaultNames.has(profile.display_name) && attributes.name) {
          const updatedProfile = await updateMyProfile({
            display_name: cognitoName,
            jlpt_level: profile.jlpt_level,
            daily_goal_minutes: profile.daily_goal_minutes,
          });

          displayName = updatedProfile.display_name;
        } else {
          displayName = profile.display_name || cognitoName;
        }
      } catch {
        // Backend profile boleh belum aktif saat frontend diuji secara terpisah.
      }

      setUser({
        sub: cognitoUser.userId,
        email: attributes.email ?? "",
        name: displayName,
      });

      return true;
    } catch {
      setAccessToken(null);
      setUser(null);
      return false;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  const logout = useCallback(async () => {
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
    [user, isLoading, refreshSession, logout],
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
    throw new Error("useAuth harus digunakan di dalam AuthProvider.");
  }

  return context;
}
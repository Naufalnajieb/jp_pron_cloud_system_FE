import { useState } from "react";
import { useNavigate } from "react-router";
import { LogOut, Moon, Sun, UserRound } from "lucide-react";

import { useAuth } from "../../features/auth/AuthProvider";
import "./Topbar.css";

type ThemeMode = "light" | "dark";

interface TopbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export default function Topbar({ theme, onToggleTheme }: TopbarProps) {
  const navigate = useNavigate();
  const { user, logout } = useAuth();

  const [isLoggingOut, setIsLoggingOut] = useState(false);

  const isDark = theme === "dark";
  const ThemeIcon = isDark ? Sun : Moon;

  async function handleLogout() {
    setIsLoggingOut(true);

    try {
      await logout();
    } catch {
      // Sesi lokal tetap dihapus oleh AuthProvider.
    } finally {
      setIsLoggingOut(false);
      navigate("/login", { replace: true });
    }
  }

  return (
    <header className="topbar" aria-label="Toolbar">
      <div className="topbar-spacer" />

      <div className="topbar-actions">
        <button
          className="topbar-theme-toggle"
          type="button"
          onClick={onToggleTheme}
          aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
          aria-pressed={isDark}
        >
          <ThemeIcon size={17} />
        </button>

        <div className="topbar-user" title={user?.email || "Akun KOTO"}>
          <span className="topbar-user-avatar" aria-hidden="true">
            {user?.name?.trim().charAt(0).toUpperCase() || (
              <UserRound size={17} />
            )}
          </span>

          <span className="topbar-user-name">
            {user?.name || "Learner"}
          </span>
        </div>

        <button
          className="topbar-logout"
          type="button"
          onClick={() => void handleLogout()}
          disabled={isLoggingOut}
          aria-label="Keluar dari akun"
          title="Keluar"
        >
          <LogOut size={17} />
          <span>{isLoggingOut ? "Keluar..." : "Keluar"}</span>
        </button>
      </div>
    </header>
  );
}
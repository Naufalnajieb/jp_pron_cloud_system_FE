import { Moon, Sun, UserRound } from "lucide-react";
import "./Topbar.css";

type ThemeMode = "light" | "dark";

interface TopbarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

export default function Topbar({
  theme,
  onToggleTheme,
}: TopbarProps) {
  const isDark = theme === "dark";
  const ThemeIcon = isDark ? Sun : Moon;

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

        <div
          className="topbar-account-placeholder"
          aria-label="Area akun pengguna; login akan ditambahkan"
          title="Akun pengguna"
        >
          <UserRound size={18} strokeWidth={2} />
        </div>
      </div>
    </header>
  );
}
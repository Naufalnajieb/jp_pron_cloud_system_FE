import { useEffect, useState } from "react";
import { Outlet } from "react-router";

import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import "./AppShell.css";

type ThemeMode = "light" | "dark";

const THEME_STORAGE_KEY = "koto-theme";

// Membaca preferensi tampilan tanpa menyentuh data pengguna.
function getInitialTheme(): ThemeMode {
  try {
    return window.localStorage.getItem(THEME_STORAGE_KEY) === "dark"
      ? "dark"
      : "light";
  } catch {
    return "light";
  }
}

export default function AppShell() {
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  // Hanya preferensi visual yang disimpan pada browser.
  useEffect(() => {
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Aplikasi tetap berjalan jika akses localStorage dibatasi.
    }
  }, [theme]);

  function toggleTheme() {
    setTheme((currentTheme) =>
      currentTheme === "light" ? "dark" : "light",
    );
  }

  return (
    <div className="app-shell" data-theme={theme}>
      <Sidebar theme={theme} onToggleTheme={toggleTheme} />

      <div className="workspace">
        <Topbar theme={theme} onToggleTheme={toggleTheme} />
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
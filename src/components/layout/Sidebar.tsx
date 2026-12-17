import {
  AudioLines,
  BookOpen,
  ChartNoAxesCombined,
  House,
  Moon,
  Sun,
} from "lucide-react";
import { NavLink } from "react-router";

import "./Sidebar.css";

type ThemeMode = "light" | "dark";

interface SidebarProps {
  theme: ThemeMode;
  onToggleTheme: () => void;
}

const navigation = [
  { to: "/", label: "Beranda", icon: House, end: true },
  { to: "/materi", label: "Materi belajar", icon: BookOpen },
  { to: "/practice", label: "Practice", icon: AudioLines },
  { to: "/progress", label: "Progress", icon: ChartNoAxesCombined },
];

export default function Sidebar({
  theme,
  onToggleTheme,
}: SidebarProps) {
  const isDark = theme === "dark";
  const ThemeIcon = isDark ? Sun : Moon;

  return (
    <>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark" aria-hidden="true">こ</div>

          <div>
            <div className="brand-name">KOTO</div>
            <div className="brand-caption">
              JAPANESE LEARNING STUDIO
            </div>
          </div>
        </div>

        <p className="nav-label">Workspace</p>

        <nav className="sidebar-navigation" aria-label="Navigasi utama">
          {navigation.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `sidebar-link ${isActive ? "is-active" : ""}`
              }
            >
              <Icon size={18} strokeWidth={2} />
              <span>{label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <button
            className="sidebar-theme-toggle"
            type="button"
            onClick={onToggleTheme}
            aria-label={isDark ? "Aktifkan mode terang" : "Aktifkan mode gelap"}
            aria-pressed={isDark}
          >
            <ThemeIcon size={17} />
            <span>{isDark ? "Mode terang" : "Mode gelap"}</span>

            <span className={`theme-switch ${isDark ? "is-on" : ""}`}>
              <span />
            </span>
          </button>

          <p className="sidebar-footer">KOTO STUDY SPACE</p>
        </div>
      </aside>

      <nav className="mobile-nav" aria-label="Navigasi mobile">
        {navigation.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              isActive ? "is-active" : ""
            }
          >
            <Icon size={19} />
            <span>{label}</span>
          </NavLink>
        ))}
      </nav>
    </>
  );
}
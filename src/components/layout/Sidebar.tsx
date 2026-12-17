import {
  AudioLines,
  BookOpen,
  ChartNoAxesCombined,
  House,
  Sparkles,
} from "lucide-react";
import { NavLink } from "react-router";
import "./Sidebar.css";

const navigation = [
  { to: "/", label: "Beranda", icon: House, end: true },
  { to: "/materi", label: "Materi belajar", icon: BookOpen },
  { to: "/latihan", label: "Latihan", icon: AudioLines },
  { to: "/progres", label: "Progres", icon: ChartNoAxesCombined },
];

export default function Sidebar() {
  return (
    <>
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-mark">こ</div>
          <div>
            <div className="brand-name">KOTO</div>
            <div className="brand-caption">
              JAPANESE LEARNING STUDIO
            </div>
          </div>
        </div>

        <p className="nav-label">Workspace</p>

        <nav aria-label="Navigasi utama">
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
          <div className="sidebar-note">
            <Sparkles size={18} color="#f5d77d" />

            <div className="sidebar-note-title">
              Little steps, big progress.
            </div>

            <p className="sidebar-note-description">
              Konsistensi kecil setiap hari akan membentuk kemampuan
              bahasa Jepang yang lebih baik.
            </p>
          </div>

          <p className="sidebar-footer">
            KOTO STUDY SPACE · 2026
          </p>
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
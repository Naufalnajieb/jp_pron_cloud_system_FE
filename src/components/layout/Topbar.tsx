import { Flame, UserRound } from "lucide-react";
import { useLocation } from "react-router";
import "./Topbar.css";

const pageInfo: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Dashboard",
    subtitle: "Your personal Japanese learning space",
  },
  "/materi": {
    title: "Materi pembelajaran",
    subtitle: "Explore Japanese sentences and expressions",
  },
  "/latihan": {
    title: "Pronunciation studio",
    subtitle: "Practice, record, and improve your Japanese",
  },
  "/progres": {
    title: "Learning progress",
    subtitle: "Your journey, one practice at a time",
  },
};

export default function Topbar() {
  const location = useLocation();
  const currentPage = pageInfo[location.pathname] ?? {
    title: "KOTO Workspace",
    subtitle: "Your personal Japanese learning space",
  };

  return (
    <header className="topbar">
      <div className="topbar-heading">
        <div className="topbar-title">{currentPage.title}</div>
        <div className="topbar-subtitle">{currentPage.subtitle}</div>
      </div>

      <div className="topbar-actions">
        <div className="streak-pill">
          <Flame size={15} fill="#EF9B38" color="#EF9B38" />
          <span>0 day streak</span>
        </div>

        <div className="avatar" aria-label="Profil pengguna">
          <UserRound size={18} strokeWidth={2.1} />
        </div>
      </div>
    </header>
  );
}
import { Flame } from "lucide-react";
import { useLocation } from "react-router";
import "./Topbar.css";

const pageTitles: Record<string, string> = {
  "/": "Dashboard",
  "/materi": "Materi pembelajaran",
  "/latihan": "Practice studio",
  "/progres": "Learning progress",
};

export default function Topbar() {
  const location = useLocation();
  const title = pageTitles[location.pathname] ?? "KOTO Workspace";

  return (
    <header className="topbar">
      <div>
        <div className="topbar-title">{title}</div>
        <div className="topbar-subtitle">
          Your personal Japanese learning space
        </div>
      </div>

      <div className="topbar-actions">
        <div className="streak-pill">
          <Flame size={15} fill="#ef9b38" color="#ef9b38" />
          <span>0 day streak</span>
        </div>

        <div className="avatar" aria-label="Profil pengguna">
          K
        </div>
      </div>
    </header>
  );
}
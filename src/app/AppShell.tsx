import { Outlet } from "react-router";
import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";
import "./AppShell.css";

export default function AppShell() {
  return (
    <div className="app-shell">
      <Sidebar />

      <div className="workspace">
        <Topbar />
        <main>
          <Outlet />
        </main>
      </div>
    </div>
  );
}
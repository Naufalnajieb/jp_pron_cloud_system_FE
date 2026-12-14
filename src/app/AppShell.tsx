import { useLayoutEffect } from "react";
import { Outlet, useLocation } from "react-router";

import Sidebar from "../components/layout/Sidebar";
import Topbar from "../components/layout/Topbar";

import "./AppShell.css";

export default function AppShell() {
  const location = useLocation();

  // Kembalikan posisi halaman ke atas
  // setiap kali pengguna berpindah route atau exercise.
  useLayoutEffect(() => {
    const scrollContainer = document.scrollingElement;

    if (scrollContainer) {
      scrollContainer.scrollTop = 0;
    }
  }, [location.pathname, location.search]);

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
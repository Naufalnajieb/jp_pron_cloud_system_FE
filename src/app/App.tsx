import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";

import AppShell from "./AppShell";
import PageLoader from "../components/ui/PageLoader";

const DashboardPage = lazy(
  () => import("../features/dashboard/DashboardPage"),
);

const ExercisesPage = lazy(
  () => import("../features/exercises/ExercisesPage"),
);

const PracticePage = lazy(
  () => import("../features/practice/PracticePage"),
);

const ProgressPage = lazy(
  () => import("../features/progress/ProgressPage"),
);

function NotFoundPage() {
  return (
    <div className="content-area">
      <div className="module-placeholder">
        <p className="page-eyebrow">404 — NOT FOUND</p>

        <h1 className="page-title">
          Halaman tidak ditemukan.
        </h1>

        <p className="page-description">
          Sepertinya halaman yang kamu cari tidak tersedia.
        </p>
      </div>
    </div>
  );
}

export default function App() {
  return (
    <Suspense fallback={<PageLoader />}>
      <Routes>
        <Route element={<AppShell />}>
          <Route index element={<DashboardPage />} />
          <Route path="/materi" element={<ExercisesPage />} />
          <Route path="/latihan" element={<PracticePage />} />
          <Route path="/progres" element={<ProgressPage />} />

          <Route
            path="/login"
            element={<Navigate to="/" replace />}
          />

          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </Suspense>
  );
}
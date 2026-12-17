import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";

import LoginPage from "../features/auth/LoginPage";
import RegisterPage from "../features/auth/RegisterPage";
import VerifyEmailPage from "../features/auth/VerifyEmailPage";
import ForgotPasswordPage from "../features/auth/ForgotPasswordPage";

import RequireAuth, {
  GuestOnly,
} from "../features/auth/RequireAuth";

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
        {/* Halaman autentikasi hanya untuk pengguna yang belum login. */}
        <Route element={<GuestOnly />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/verify-email" element={<VerifyEmailPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
        </Route>

        {/* Halaman aplikasi hanya bisa dibuka setelah autentikasi. */}
        <Route element={<RequireAuth />}>
          <Route element={<AppShell />}>
            <Route index element={<DashboardPage />} />
            <Route path="materi" element={<ExercisesPage />} />
            <Route path="practice" element={<PracticePage />} />

            {/* Redirect URL lama agar bookmark latihan tetap berfungsi. */}
            <Route
              path="latihan"
              element={<Navigate to="/practice" replace />}
            />

            <Route path="progress" element={<ProgressPage />} />
          </Route>
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
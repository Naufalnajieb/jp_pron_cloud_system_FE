import { lazy, Suspense } from "react";
import { Navigate, Route, Routes } from "react-router";

import RequireAuth, {
  GuestOnly,
} from "../features/auth/RequireAuth";
import AppShell from "./AppShell";
import PageLoader from "../components/ui/PageLoader";

// Semua halaman dimuat saat rute dibuka, termasuk halaman autentikasi.
const LoginPage = lazy(() => import("../features/auth/LoginPage"));
const RegisterPage = lazy(() => import("../features/auth/RegisterPage"));
const VerifyEmailPage = lazy(() => import("../features/auth/VerifyEmailPage"));
const ForgotPasswordPage = lazy(
  () => import("../features/auth/ForgotPasswordPage"),
);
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
        <h1 className="page-title">Halaman tidak ditemukan.</h1>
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

            {/* URL lama tetap diarahkan ke halaman Practice. */}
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

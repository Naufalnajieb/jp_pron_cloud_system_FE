import { Navigate, Outlet, useLocation } from "react-router";

import { useAuth } from "./AuthProvider";

export default function RequireAuth() {
  const { isAuthenticated, isLoading } = useAuth();
  const location = useLocation();

  // Jangan mengalihkan pengguna sebelum pemeriksaan sesi selesai.
  if (isLoading) {
    return (
      <div className="auth-route-loading">
        Memeriksa sesi pengguna...
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <Navigate
        to="/login"
        replace
        state={{ from: location.pathname }}
      />
    );
  }

  return <Outlet />;
}

export function GuestOnly() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return (
      <div className="auth-route-loading">
        Memeriksa sesi pengguna...
      </div>
    );
  }

  if (isAuthenticated) {
    return <Navigate to="/" replace />;
  }

  return <Outlet />;
}
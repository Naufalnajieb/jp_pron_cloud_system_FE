import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowRight, Eye, EyeOff } from "lucide-react";

import AuthLayout from "./AuthLayout";
import { loginWithEmail } from "./authService";
import { useAuth } from "./AuthProvider";

export default function LoginPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const { refreshSession } = useAuth();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const navigationState = location.state as {
    from?: string;
    message?: string;
  } | null;

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setIsSubmitting(true);

    try {
        await loginWithEmail(email, password);
        const sessionReady = await refreshSession();

        if (!sessionReady) {
        throw new Error(
            "Login berhasil, tetapi sesi pengguna belum dapat dipulihkan. Periksa konfigurasi Cognito.",
        );
        }

      navigate(navigationState?.from ?? "/", {
        replace: true,
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Login gagal. Silakan coba kembali.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Selamat datang kembali."
      description="Masuk untuk melanjutkan perjalanan belajar bahasa Jepangmu."
    >
      {navigationState?.message && (
        <div className="auth-message auth-message-success">
          {navigationState.message}
        </div>
      )}

      {errorMessage && (
        <div
          className="auth-message auth-message-error"
          role="alert"
        >
          {errorMessage}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="login-email">Email</label>

          <input
            id="login-email"
            className="auth-input"
            type="email"
            placeholder="nama@email.com"
            autoComplete="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="login-password">Password</label>

          <div className="auth-input-wrap">
            <input
              id="login-password"
              className="auth-input has-toggle"
              type={showPassword ? "text" : "password"}
              placeholder="Masukkan password"
              autoComplete="current-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              required
            />

            <button
              className="auth-password-toggle"
              type="button"
              aria-label={
                showPassword ? "Sembunyikan password" : "Tampilkan password"
              }
              onClick={() => setShowPassword((current) => !current)}
            >
              {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </div>

        <div className="auth-form-row">
          <Link className="auth-text-link" to="/forgot-password">
            Lupa password?
          </Link>
        </div>

        <button
          className="auth-submit"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Sedang masuk..." : "Masuk ke KOTO"}
          {!isSubmitting && <ArrowRight size={17} />}
        </button>
      </form>

      <p className="auth-footer">
        Belum memiliki akun?
        <Link className="auth-text-link" to="/register">
          Daftar sekarang
        </Link>
      </p>
    </AuthLayout>
  );
}
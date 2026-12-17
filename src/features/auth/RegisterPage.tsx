import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowRight, Eye, EyeOff } from "lucide-react";

import AuthLayout from "./AuthLayout";
import { registerWithEmail } from "./authService";

export default function RegisterPage() {
  const navigate = useNavigate();

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");

    if (password !== confirmPassword) {
      setErrorMessage("Konfirmasi password belum cocok.");
      return;
    }

    if (
      password.length < 8 ||
      !/[a-z]/.test(password) ||
      !/[A-Z]/.test(password) ||
      !/[0-9]/.test(password)
    ) {
      setErrorMessage(
        "Password harus minimal 8 karakter dan memiliki huruf besar, huruf kecil, serta angka.",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      const result = await registerWithEmail(name, email, password);

      if (result.confirmationRequired) {
        navigate("/verify-email", {
          replace: true,
          state: {
            email: result.email,
            destination: result.deliveryDestination,
          },
        });

        return;
      }

      navigate("/login", {
        replace: true,
        state: {
          message: "Pendaftaran berhasil. Silakan masuk.",
        },
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Pendaftaran gagal. Silakan coba kembali.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Buat akun KOTO."
      description="Mulai perjalanan latihan pelafalan bahasa Jepangmu."
    >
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
          <label htmlFor="register-name">Nama</label>

          <input
            id="register-name"
            className="auth-input"
            type="text"
            placeholder="Nama lengkap"
            autoComplete="name"
            value={name}
            onChange={(event) => setName(event.target.value)}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="register-email">Email</label>

          <input
            id="register-email"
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
          <label htmlFor="register-password">Password</label>

          <div className="auth-input-wrap">
            <input
              id="register-password"
              className="auth-input has-toggle"
              type={showPassword ? "text" : "password"}
              placeholder="Buat password"
              autoComplete="new-password"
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

        <div className="auth-field">
          <label htmlFor="register-confirm-password">
            Konfirmasi password
          </label>

          <input
            id="register-confirm-password"
            className="auth-input"
            type="password"
            placeholder="Ulangi password"
            autoComplete="new-password"
            value={confirmPassword}
            onChange={(event) => setConfirmPassword(event.target.value)}
            required
          />
        </div>

        <button
          className="auth-submit auth-submit-accent"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Membuat akun..." : "Buat akun"}
          {!isSubmitting && <ArrowRight size={17} />}
        </button>
      </form>

      <p className="auth-footer">
        Sudah memiliki akun?
        <Link className="auth-text-link" to="/login">
          Masuk
        </Link>
      </p>
    </AuthLayout>
  );
}
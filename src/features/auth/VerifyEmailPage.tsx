import { useState, type FormEvent } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ArrowRight, RefreshCw } from "lucide-react";

import AuthLayout from "./AuthLayout";
import {
  confirmRegistration,
  resendRegistrationCode,
} from "./authService";

export default function VerifyEmailPage() {
  const navigate = useNavigate();
  const location = useLocation();

  const navigationState = location.state as {
    email?: string;
    destination?: string;
  } | null;

  const [email, setEmail] = useState(navigationState?.email ?? "");
  const [code, setCode] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (!email.trim()) {
      setErrorMessage("Masukkan alamat email terlebih dahulu.");
      return;
    }

    setIsSubmitting(true);

    try {
      await confirmRegistration(email, code);

      navigate("/login", {
        replace: true,
        state: {
          message: "Email berhasil diverifikasi. Sekarang kamu bisa masuk.",
        },
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Verifikasi gagal. Periksa kembali kode yang dimasukkan.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResendCode() {
    setErrorMessage("");
    setSuccessMessage("");

    if (!email.trim()) {
      setErrorMessage("Masukkan alamat email terlebih dahulu.");
      return;
    }

    setIsResending(true);

    try {
      await resendRegistrationCode(email);

      setSuccessMessage("Kode verifikasi baru sudah dikirim.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Kode verifikasi belum dapat dikirim.",
      );
    } finally {
      setIsResending(false);
    }
  }

  return (
    <AuthLayout
      title="Verifikasi email."
      description={
        navigationState?.destination
          ? `Kode verifikasi dikirim ke ${navigationState.destination}.`
          : "Masukkan kode yang dikirim ke alamat email terdaftar."
      }
    >
      {errorMessage && (
        <div className="auth-message auth-message-error" role="alert">
          {errorMessage}
        </div>
      )}

      {successMessage && (
        <div className="auth-message auth-message-success" role="status">
          {successMessage}
        </div>
      )}

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-field">
          <label htmlFor="verify-email">Email</label>

          <input
            id="verify-email"
            className="auth-input"
            type="email"
            autoComplete="email"
            placeholder="nama@email.com"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
        </div>

        <div className="auth-field">
          <label htmlFor="verify-code">Kode verifikasi</label>

          <input
            id="verify-code"
            className="auth-input"
            type="text"
            inputMode="numeric"
            autoComplete="one-time-code"
            placeholder="Masukkan kode dari email"
            maxLength={10}
            value={code}
            onChange={(event) => {
              setCode(event.target.value.replace(/\s/g, ""));
            }}
            required
          />
        </div>

        <button
          className="auth-submit"
          type="submit"
          disabled={isSubmitting}
        >
          {isSubmitting ? "Memverifikasi..." : "Verifikasi email"}
          {!isSubmitting && <ArrowRight size={17} />}
        </button>

        <button
          className="auth-submit auth-submit-accent"
          type="button"
          onClick={handleResendCode}
          disabled={isResending}
        >
          <RefreshCw size={16} />
          {isResending ? "Mengirim kode..." : "Kirim ulang kode"}
        </button>
      </form>

      <p className="auth-footer">
        Sudah memverifikasi email?
        <Link className="auth-text-link" to="/login">
          Masuk
        </Link>
      </p>
    </AuthLayout>
  );
}
import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router";
import { ArrowLeft, ArrowRight } from "lucide-react";

import AuthLayout from "./AuthLayout";
import {
  completePasswordReset,
  requestPasswordReset,
} from "./authService";

type ResetStage = "request" | "confirm";

export default function ForgotPasswordPage() {
  const navigate = useNavigate();

  const [stage, setStage] = useState<ResetStage>("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [successMessage, setSuccessMessage] = useState("");

  async function handleRequestCode(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");
    setIsSubmitting(true);

    try {
      await requestPasswordReset(email);

      setStage("confirm");
      setSuccessMessage("Kode reset password sudah diminta. Periksa email kamu.");
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Permintaan reset password gagal.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleResetPassword(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage("");
    setSuccessMessage("");

    if (newPassword !== confirmPassword) {
      setErrorMessage("Konfirmasi password belum cocok.");
      return;
    }

    if (
      newPassword.length < 8 ||
      !/[a-z]/.test(newPassword) ||
      !/[A-Z]/.test(newPassword) ||
      !/[0-9]/.test(newPassword)
    ) {
      setErrorMessage(
        "Password harus minimal 8 karakter dan memiliki huruf besar, huruf kecil, serta angka.",
      );
      return;
    }

    setIsSubmitting(true);

    try {
      await completePasswordReset(email, code, newPassword);

      navigate("/login", {
        replace: true,
        state: {
          message: "Password berhasil diperbarui. Silakan masuk kembali.",
        },
      });
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : "Password belum dapat diperbarui.",
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <AuthLayout
      title="Atur ulang password."
      description={
        stage === "request"
          ? "Masukkan email akun KOTO untuk menerima kode reset."
          : "Masukkan kode dari email dan tentukan password baru."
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

      {stage === "request" ? (
        <form className="auth-form" onSubmit={handleRequestCode}>
          <div className="auth-field">
            <label htmlFor="reset-email">Email</label>

            <input
              id="reset-email"
              className="auth-input"
              type="email"
              autoComplete="email"
              placeholder="nama@email.com"
              value={email}
              onChange={(event) => setEmail(event.target.value)}
              required
            />
          </div>

          <button
            className="auth-submit"
            type="submit"
            disabled={isSubmitting}
          >
            {isSubmitting ? "Mengirim permintaan..." : "Kirim kode reset"}
            {!isSubmitting && <ArrowRight size={17} />}
          </button>
        </form>
      ) : (
        <form className="auth-form" onSubmit={handleResetPassword}>
          <div className="auth-field">
            <label htmlFor="reset-code">Kode reset</label>

            <input
              id="reset-code"
              className="auth-input"
              type="text"
              inputMode="numeric"
              autoComplete="one-time-code"
              placeholder="Masukkan kode dari email"
              value={code}
              onChange={(event) => setCode(event.target.value.trim())}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="new-password">Password baru</label>

            <input
              id="new-password"
              className="auth-input"
              type="password"
              autoComplete="new-password"
              placeholder="Password baru"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
          </div>

          <div className="auth-field">
            <label htmlFor="confirm-new-password">
              Konfirmasi password baru
            </label>

            <input
              id="confirm-new-password"
              className="auth-input"
              type="password"
              autoComplete="new-password"
              placeholder="Ulangi password baru"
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
            {isSubmitting ? "Memperbarui password..." : "Simpan password baru"}
            {!isSubmitting && <ArrowRight size={17} />}
          </button>
        </form>
      )}

      <p className="auth-footer">
        <Link className="auth-text-link" to="/login">
          <ArrowLeft
            size={14}
            style={{ display: "inline", verticalAlign: "middle", marginRight: 5 }}
          />
          Kembali ke login
        </Link>
      </p>
    </AuthLayout>
  );
}
import type { PropsWithChildren } from "react";

import "./AuthLayout.css";

interface AuthLayoutProps extends PropsWithChildren {
  title: string;
  description: string;
}

export default function AuthLayout({
  title,
  description,
  children,
}: AuthLayoutProps) {
  return (
    <main className="auth-shell">
      <section className="auth-aside">
        <div className="auth-aside-top">
          <div className="auth-logo-mark">K</div>
          <span>KOTO</span>
        </div>

        <div className="auth-aside-content">
          <div className="auth-symbol-wrap">
            <span className="auth-symbol">声</span>
            <span className="auth-symbol-orbit auth-symbol-orbit-one" />
            <span className="auth-symbol-orbit auth-symbol-orbit-two" />
          </div>

          <div>
            <p className="auth-japanese-line">
              自分の声で、日本語を伝えよう。
            </p>

            <h2>
              Temukan suara,
              <br />
              sempurnakan pelafalan.
            </h2>

            <p className="auth-aside-description">
              Latihan kecil yang konsisten membawa kamu
              lebih dekat pada pelafalan bahasa Jepang
              yang alami.
            </p>
          </div>
        </div>

        <div className="auth-aside-bottom">
          <span>Japanese Pronunciation Cloud System</span>
          <span>日本語を、もっと自然に。</span>
        </div>
      </section>

      <section className="auth-main">
        <div className="auth-mobile-logo">
          <div className="auth-logo-mark">K</div>
          <span>KOTO</span>
        </div>

        <div className="auth-content">
          <h1>{title}</h1>
          <p className="auth-description">{description}</p>

          {children}
        </div>

        <p className="auth-copyright">
          © {new Date().getFullYear()} KOTO
        </p>
      </section>
    </main>
  );
}
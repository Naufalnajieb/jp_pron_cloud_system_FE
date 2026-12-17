import type { ReactNode } from "react";
import "./SectionHero.css";

interface SectionHeroProps {
  eyebrow?: string;
  title: ReactNode;
  description?: string;
  actions?: ReactNode;
  visual?: ReactNode;
}

export default function SectionHero({
  eyebrow,
  title,
  description,
  actions,
  visual,
}: SectionHeroProps) {
  return (
    <section className="section-hero">
      <div className="section-hero-content">
        {eyebrow && (
          <span className="section-hero-eyebrow">
            {eyebrow}
          </span>
        )}

        <h2 className="section-hero-title">
          {title}
        </h2>

        {description && (
          <p className="section-hero-description">
            {description}
          </p>
        )}

        {actions && (
          <div className="section-hero-actions">
            {actions}
          </div>
        )}
      </div>

      {visual && (
        <div className="section-hero-visual" aria-hidden="true">
          {visual}
        </div>
      )}
    </section>
  );
}
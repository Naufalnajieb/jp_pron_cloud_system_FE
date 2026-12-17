import {
  ChartNoAxesCombined,
  Trophy,
} from "lucide-react";

import ModuleIntro from "../../components/ui/ModuleIntro";
import "./ProgressPage.css";

export default function ProgressPage() {
  return (
    <div className="content-area progress-page">
      <ModuleIntro
        eyebrow="YOUR JOURNEY"
        title="Look how far you've come."
        description="Pantau perkembangan, konsistensi latihan,
        dan hasil pelafalanmu."
      />

      <section className="module-placeholder">
        <div className="module-placeholder-icon">
          <ChartNoAxesCombined size={25} />
        </div>

        <div className="page-eyebrow">
          PERSONAL ANALYTICS
        </div>

        <h2 className="page-title module-title">
          Your progress, visualized.
        </h2>

        <p className="page-description module-description">
          Ringkasan skor, grafik perkembangan, frekuensi latihan,
          dan riwayat assessment akan dihubungkan ke Progress Service.
        </p>

        <div className="progress-note">
          <Trophy size={15} />
          Every practice counts.
        </div>
      </section>
    </div>
  );
}
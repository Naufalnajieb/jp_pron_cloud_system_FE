import { AudioLines, Mic2 } from "lucide-react";
import ModuleIntro from "../../components/ui/ModuleIntro";
import "./PracticePage.css";

export default function PracticePage() {
  return (
    <div className="content-area practice-page">
      <ModuleIntro
        eyebrow="PRONUNCIATION STUDIO"
        title="Let's find your voice."
        description="Latih pelafalan bahasa Jepang dan dapatkan feedback
        dari sistem penilaian."
      />

      <section className="module-placeholder">
        <div className="module-placeholder-icon">
          <Mic2 size={25} />
        </div>

        <div className="page-eyebrow">
          SPEAK WITH CONFIDENCE
        </div>

        <h2 className="page-title module-title">
          Your practice studio awaits.
        </h2>

        <p className="page-description module-description">
          Modul berikutnya akan mencakup pemilihan kalimat,
          microphone, perekaman audio, pengiriman rekaman, dan
          pemrosesan assessment.
        </p>

        <div className="practice-engine">
          <AudioLines size={15} />
          Japanese pronunciation · Pronunciada
        </div>
      </section>
    </div>
  );
}
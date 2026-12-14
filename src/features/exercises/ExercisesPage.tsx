import { BookOpen } from "lucide-react";
import ModuleIntro from "../../components/ui/ModuleIntro";
import "./ExercisesPage.css";

export default function ExercisesPage() {
  return (
    <div className="content-area exercises-page">
      <ModuleIntro
        eyebrow="LEARNING LIBRARY"
        title="Find your next word."
        description="Jelajahi materi bahasa Jepang berdasarkan level,
        topik, dan kemampuan."
      />

      <section className="module-placeholder">
        <div className="module-placeholder-icon">
          <BookOpen size={25} />
        </div>

        <div className="page-eyebrow">
          YOUR LEARNING COLLECTION
        </div>

        <h2 className="page-title module-title">
          Materi belajar sedang disiapkan.
        </h2>

        <p className="page-description module-description">
          Halaman ini akan terhubung dengan Learning Content Service,
          termasuk filter JLPT, topik, pencarian kalimat, dan detail materi.
        </p>
      </section>
    </div>
  );
}
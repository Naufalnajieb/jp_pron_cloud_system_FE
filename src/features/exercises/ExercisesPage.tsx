import { useDeferredValue, useEffect, useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Link } from "react-router";
import { motion } from "motion/react";
import {
  BookOpenText,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  LoaderCircle,
  Search,
} from "lucide-react";

import SectionHero from "../../components/ui/SectionHero";
import type { Exercise } from "./exercise.types";
import { getExerciseErrorMessage, getExercises } from "./exerciseService";
import "./ExercisesPage.css";

const PAGE_SIZE = 20;
const PAGE_WINDOW = 5;

function ExerciseCard({ exercise }: { exercise: Exercise }) {
  const sourceLabel = exercise.source?.provider
    ? `${exercise.source.provider}${exercise.source.license ? ` · ${exercise.source.license}` : ""}`
    : "KOTO learning content";

  return (
    <motion.article
      className="exercise-card"
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="exercise-sentence" lang="ja">
        {exercise.sentence_ja}
      </div>

      {exercise.reading_kana && (
        <div className="exercise-reading" lang="ja">
          {exercise.reading_kana}
        </div>
      )}

      {exercise.romaji && (
        <div className="exercise-romaji">
          {exercise.romaji}
        </div>
      )}

      <div className="exercise-translation">
        <span>ARTI BAHASA INDONESIA</span>
        <p>{exercise.translation || "Terjemahan belum tersedia."}</p>
      </div>

      <div className="exercise-card-footer">
        <span className="exercise-source" title={sourceLabel}>
          {sourceLabel}
        </span>

        <Link
          className="exercise-practice-link"
          to={`/practice?exerciseId=${encodeURIComponent(exercise.id)}`}
          aria-label={`Latih kalimat ${exercise.sentence_ja}`}
        >
          Latih kalimat
        </Link>
      </div>
    </motion.article>
  );
}

function getPageNumbers(currentPage: number, totalPages: number): number[] {
  if (totalPages <= PAGE_WINDOW) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const halfWindow = Math.floor(PAGE_WINDOW / 2);
  let start = Math.max(1, currentPage - halfWindow);
  const end = Math.min(totalPages, start + PAGE_WINDOW - 1);
  start = Math.max(1, end - PAGE_WINDOW + 1);

  return Array.from(
    { length: end - start + 1 },
    (_, index) => start + index,
  );
}

export default function ExercisesPage() {
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const deferredSearch = useDeferredValue(search.trim());

  useEffect(() => {
    setPage(1);
  }, [deferredSearch]);

  const exercisesQuery = useQuery({
    queryKey: ["learning", "exercises", page, deferredSearch],
    queryFn: ({ signal }) =>
      getExercises(
        {
          page,
          pageSize: PAGE_SIZE,
          search: deferredSearch || undefined,
        },
        signal,
      ),
    staleTime: 60_000,
  });

  const exercises = exercisesQuery.data?.data ?? [];
  const total = exercisesQuery.data?.meta.total ?? 0;
  const totalPages = exercisesQuery.data?.meta.total_pages ?? 0;

  const pageNumbers = useMemo(
    () => getPageNumbers(page, totalPages),
    [page, totalPages],
  );

  return (
    <motion.div
      className="content-area exercises-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      <SectionHero
        eyebrow="LEARNING LIBRARY"
        title={
          <>
            Temukan kalimat
            <br />
            bahasa Jepang berikutnya.
          </>
        }
        description="Jelajahi kalimat bahasa Jepang beserta arti bahasa Indonesianya, lalu pilih materi untuk berlatih pelafalan."
        visual={
          <motion.div
            className="section-hero-symbol"
            animate={{ y: [0, -7, 0], rotate: [-4, 0, -4] }}
            transition={{
              duration: 4.5,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            学
          </motion.div>
        }
      />

      {/* Search bar sengaja dipertahankan. */}
      <section className="exercise-toolbar" aria-label="Pencarian materi">
        <div className="exercise-search">
          <Search size={17} aria-hidden="true" />

          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Cari kalimat, kana, romaji, atau arti…"
            aria-label="Cari materi"
          />

          {search && (
            <button
              type="button"
              className="exercise-search-clear"
              onClick={() => setSearch("")}
              aria-label="Hapus pencarian"
            >
              ×
            </button>
          )}
        </div>
      </section>

      <div className="exercise-results-heading">
        <div>
          <h2>Kalimat latihan</h2>
          <p>
            {exercisesQuery.isPending
              ? "Mengambil materi…"
              : `${total.toLocaleString("id-ID")} materi tersedia`}
          </p>
        </div>
      </div>

      {exercisesQuery.isPending ? (
        <div className="exercise-grid" aria-label="Memuat materi">
          {Array.from({ length: 6 }, (_, index) => (
            <div className="exercise-skeleton" key={index}>
              <span />
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>
      ) : exercisesQuery.isError ? (
        <div className="exercise-state exercise-state-error" role="alert">
          <BookOpenText size={25} />
          <strong>Materi belum dapat dimuat.</strong>
          <p>{getExerciseErrorMessage(exercisesQuery.error)}</p>
          <button type="button" onClick={() => void exercisesQuery.refetch()}>
            Coba lagi
          </button>
        </div>
      ) : exercises.length === 0 ? (
        <div className="exercise-state">
          <Search size={25} />
          <strong>Tidak ada kalimat yang cocok.</strong>
          <p>Coba kata pencarian lain.</p>

          {search && (
            <button type="button" onClick={() => setSearch("")}>
              Hapus pencarian
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="exercise-grid" aria-live="polite">
            {exercises.map((exercise) => (
              <ExerciseCard key={exercise.id} exercise={exercise} />
            ))}
          </div>

          {totalPages > 1 && (
            <nav className="exercise-pagination" aria-label="Halaman materi">
              <button
                type="button"
                aria-label="Halaman pertama"
                onClick={() => setPage(1)}
                disabled={page === 1 || exercisesQuery.isFetching}
              >
                <ChevronsLeft size={16} />
              </button>

              <button
                type="button"
                aria-label="Halaman sebelumnya"
                onClick={() => setPage((value) => Math.max(1, value - 1))}
                disabled={page === 1 || exercisesQuery.isFetching}
              >
                <ChevronLeft size={16} />
              </button>

              {pageNumbers.map((number) => (
                <button
                  type="button"
                  key={number}
                  className={number === page ? "is-active" : ""}
                  aria-current={number === page ? "page" : undefined}
                  onClick={() => setPage(number)}
                  disabled={exercisesQuery.isFetching}
                >
                  {number}
                </button>
              ))}

              <button
                type="button"
                aria-label="Halaman berikutnya"
                onClick={() => setPage((value) => Math.min(totalPages, value + 1))}
                disabled={page >= totalPages || exercisesQuery.isFetching}
              >
                <ChevronRight size={16} />
              </button>

              <button
                type="button"
                aria-label="Halaman terakhir"
                onClick={() => setPage(totalPages)}
                disabled={page >= totalPages || exercisesQuery.isFetching}
              >
                <ChevronsRight size={16} />
              </button>

              {exercisesQuery.isFetching && (
                <LoaderCircle
                  size={15}
                  className="is-spinning"
                  aria-label="Memuat halaman"
                />
              )}
            </nav>
          )}
        </>
      )}

      <p className="exercise-data-note">
        Materi yang belum pernah diselesaikan ditampilkan lebih dahulu.
        Pencarian dan pagination diproses oleh Learning Service.
      </p>
    </motion.div>
  );
}
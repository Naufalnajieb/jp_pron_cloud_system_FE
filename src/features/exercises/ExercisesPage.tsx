import { useMemo, useState, type FormEvent } from "react";
import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Link } from "react-router";

import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  BookOpenText,
  CircleAlert,
  Filter,
  Mic2,
  RefreshCw,
  Search,
  SlidersHorizontal,
  Sparkles,
  X,
} from "lucide-react";

import ModuleIntro from "../../components/ui/ModuleIntro";

import {
  getExerciseErrorMessage,
  getExercises,
} from "./exerciseService";

import type { Exercise } from "./exercise.types";

import "./ExercisesPage.css";

const PAGE_SIZE = 12;

const JLPT_LEVELS = [
  "N5",
  "N4",
  "N3",
  "N2",
  "N1",
];

function formatTopic(topic?: string): string {
  if (!topic) return "General";

  return topic
    .split(/[-_\s]+/g)
    .filter(Boolean)
    .map((word) =>
      word.charAt(0).toUpperCase() + word.slice(1),
    )
    .join(" ");
}

function ExerciseCard({
  exercise,
  index,
}: {
  exercise: Exercise;
  index: number;
}) {
  return (
    <motion.article
      className="library-card"
      initial={{ opacity: 0, y: 13 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.25,
        delay: Math.min(index * 0.035, 0.2),
      }}
      whileHover={{ y: -3 }}
    >
      <div className="library-card-topline">
        <span className="library-level-pill">
          {exercise.jlpt_level || "Japanese"}
        </span>

        <span className="library-topic-pill">
          {formatTopic(exercise.topic)}
        </span>
      </div>

      <div className="library-card-japanese">
        {exercise.sentence_ja}
      </div>

      <div className="library-card-kana">
        {exercise.reading_kana || "Bacaan kana belum tersedia"}
      </div>

      <div className="library-card-romaji">
        {exercise.romaji || "Romaji belum tersedia"}
      </div>

      <div className="library-card-meaning">
        <span>MEANING</span>

        <p>
          {exercise.translation || "Terjemahan belum tersedia."}
        </p>
      </div>

      <div className="library-card-footer">
        <div
          className="library-card-source"
          title={exercise.source?.provider || "Konten KOTO"}
        >
          <BookOpen size={13} />

          <span>
            {exercise.source?.provider || "KOTO LIBRARY"}
          </span>

          {exercise.reading_reviewed && (
            <i aria-label="Bacaan sudah ditinjau" />
          )}
        </div>

        <Link
          to={`/latihan?exerciseId=${encodeURIComponent(exercise.id)}`}
          className="library-practice-link"
          aria-label={`Latih pelafalan: ${exercise.sentence_ja}`}
        >
          <Mic2 size={14} />
          Latih
          <ArrowRight size={13} />
        </Link>
      </div>
    </motion.article>
  );
}

function CardSkeleton() {
  return (
    <div
      className="library-grid"
      aria-label="Memuat materi"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <div className="library-skeleton" key={index}>
          <span className="skeleton-chip" />
          <span className="skeleton-japanese" />
          <span className="skeleton-line" />
          <span className="skeleton-line short" />
          <span className="skeleton-meaning" />
          <span className="skeleton-footer" />
        </div>
      ))}
    </div>
  );
}

export default function ExercisesPage() {
  const [page, setPage] = useState(1);
  const [level, setLevel] = useState("");

  const [topicDraft, setTopicDraft] = useState("");
  const [topic, setTopic] = useState("");

  const [search, setSearch] = useState("");

  const exercisesQuery = useQuery({
    queryKey: [
      "learning",
      "exercises",
      page,
      level,
      topic,
    ],

    queryFn: ({ signal }) =>
      getExercises(
        {
          page,
          pageSize: PAGE_SIZE,
          level,
          topic,
        },
        signal,
      ),

    placeholderData: keepPreviousData,
    staleTime: 60_000,
  });

  const exercises = exercisesQuery.data?.data ?? [];

  const visibleExercises = useMemo(() => {
    const term = search.trim().toLocaleLowerCase();

    if (!term) return exercises;

    return exercises.filter((exercise) => [
      exercise.sentence_ja,
      exercise.reading_kana,
      exercise.romaji,
      exercise.translation,
      exercise.topic,
      exercise.jlpt_level,
    ].some((value) =>
      value?.toLocaleLowerCase().includes(term),
    ));
  }, [exercises, search]);

  const hasFilters = Boolean(
    level || topic || search.trim(),
  );

  const isInitialLoading =
    exercisesQuery.isPending && !exercisesQuery.data;

  const isRefreshing =
    exercisesQuery.isFetching && !isInitialLoading;

  function applyTopicFilter(
    event: FormEvent<HTMLFormElement>,
  ) {
    event.preventDefault();

    setPage(1);
    setTopic(topicDraft.trim());
  }

  function clearFilters() {
    setLevel("");
    setTopic("");
    setTopicDraft("");
    setSearch("");
    setPage(1);
  }

  return (
    <motion.div
      className="content-area exercises-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <ModuleIntro
        eyebrow="LEARNING LIBRARY"
        title="Find your next word."
        description="Jelajahi kalimat bahasa Jepang yang sudah tersedia di Learning Service, pahami artinya, lalu praktikkan pelafalannya."
      />

      <section className="library-banner">
        <div className="library-banner-copy">
          <span>
            <Sparkles size={14} />
            YOUR JAPANESE COLLECTION
          </span>

          <h2>
            Small words.
            <br />
            Meaningful progress.
          </h2>

          <p>
            Mulai dari kalimat sederhana. Kenali kanji,
            bacaannya, dan maknanya sebelum berlatih.
          </p>
        </div>

        <div className="library-banner-art" aria-hidden="true">
          <div className="library-banner-orbit">
            <BookOpenText size={47} strokeWidth={1.5} />
          </div>

          <span className="library-banner-char char-a">あ</span>
          <span className="library-banner-char char-ka">か</span>
          <span className="library-banner-char char-go">語</span>
        </div>
      </section>

      <section className="library-explorer">
        <div className="library-explorer-heading">
          <div>
            <span className="library-section-eyebrow">
              EXPLORE SENTENCES
            </span>

            <h2>
              Pilih materi yang ingin dipelajari.
            </h2>
          </div>

          <div className="library-loaded-count">
            <BookOpen size={14} />
            {exercises.length} dimuat
          </div>
        </div>

        <div className="library-controls">
          <label className="library-search-box">
            <Search size={16} />

            <input
              type="search"
              value={search}
              onChange={(event) =>
                setSearch(event.target.value)
              }
              placeholder="Cari kalimat, kana, romaji, atau arti..."
              aria-label="Cari materi pada halaman ini"
            />

            {search && (
              <button
                type="button"
                onClick={() => setSearch("")}
                aria-label="Hapus pencarian"
              >
                <X size={14} />
              </button>
            )}
          </label>

          <label className="library-select-box">
            <Filter size={15} />

            <select
              value={level}
              onChange={(event) => {
                setLevel(event.target.value);
                setPage(1);
              }}
              aria-label="Filter level JLPT"
            >
              <option value="">Semua level</option>

              {JLPT_LEVELS.map((item) => (
                <option value={item} key={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <form
            className="library-topic-form"
            onSubmit={applyTopicFilter}
          >
            <input
              value={topicDraft}
              onChange={(event) =>
                setTopicDraft(event.target.value)
              }
              placeholder="Filter topik..."
              aria-label="Nama topik"
            />

            <button
              type="submit"
              aria-label="Terapkan filter topik"
            >
              <SlidersHorizontal size={15} />
            </button>
          </form>

          {hasFilters && (
            <button
              type="button"
              className="library-clear-filters"
              onClick={clearFilters}
            >
              Reset
            </button>
          )}
        </div>

        <p className="library-control-hint">
          Pencarian bekerja pada materi di halaman aktif;
          level dan topik dikirim ke backend.
        </p>
      </section>

      {isInitialLoading ? (
        <CardSkeleton />
      ) : exercisesQuery.isError ? (
        <section
          className="library-state library-state-error"
          role="alert"
        >
          <div className="library-state-icon">
            <CircleAlert size={23} />
          </div>

          <h2>Materi belum dapat dimuat.</h2>

          <p>
            {getExerciseErrorMessage(exercisesQuery.error)}
          </p>

          <button
            type="button"
            onClick={() => void exercisesQuery.refetch()}
          >
            <RefreshCw size={14} />
            Coba lagi
          </button>
        </section>
      ) : visibleExercises.length === 0 ? (
        <section className="library-state">
          <div className="library-state-icon">
            <BookOpenText size={23} />
          </div>

          <h2>
            {exercises.length === 0
              ? "Belum ada materi yang tersedia."
              : "Kalimat tidak ditemukan."}
          </h2>

          <p>
            {exercises.length === 0
              ? "Materi yang aktif dan sudah ditinjau akan muncul di sini."
              : "Coba kata kunci lain atau ubah filter pencarian."}
          </p>

          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
            >
              Hapus filter
            </button>
          )}
        </section>
      ) : (
        <>
          <div className="library-results-bar">
            <div>
              <span className="library-section-eyebrow">
                AVAILABLE SENTENCES
              </span>

              <p>
                {visibleExercises.length} dari {exercises.length} materi
                · halaman {page}
              </p>
            </div>

            {isRefreshing && (
              <span className="library-refreshing">
                <RefreshCw size={13} />
                Memperbarui
              </span>
            )}
          </div>

          <div className="library-grid">
            {visibleExercises.map((exercise, index) => (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
                index={index}
              />
            ))}
          </div>

          <nav
            className="library-pagination"
            aria-label="Navigasi halaman materi"
          >
            <button
              type="button"
              disabled={page <= 1 || isRefreshing}
              onClick={() =>
                setPage((current) => Math.max(1, current - 1))
              }
            >
              <ArrowLeft size={14} />
              Sebelumnya
            </button>

            <span>
              Halaman <strong>{page}</strong>
            </span>

            <button
              type="button"
              disabled={
                exercises.length < PAGE_SIZE || isRefreshing
              }
              onClick={() =>
                setPage((current) => current + 1)
              }
            >
              Berikutnya
              <ArrowRight size={14} />
            </button>
          </nav>
        </>
      )}

      <footer className="library-bottom-note">
        <Sparkles size={13} />
        Materi ditampilkan berdasarkan data aktif dan hasil
        tinjauan yang tersimpan di backend.
      </footer>
    </motion.div>
  );
}
import {
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from "react";

import {
  useInfiniteQuery,
  useQuery,
} from "@tanstack/react-query";

import { Link } from "react-router";
import { motion } from "motion/react";

import {
  ArrowRight,
  ArrowUpRight,
  BookOpenText,
  ChevronDown,
  LoaderCircle,
  Search,
  SlidersHorizontal,
} from "lucide-react";

import SectionHero from "../../components/ui/SectionHero";
import type { Exercise } from "./exercise.types";

import {
  getExerciseErrorMessage,
  getExercises,
} from "./exerciseService";

import "./ExercisesPage.css";

const PAGE_SIZE = 50;
const LEVELS = ["N5", "N4", "N3", "N2", "N1"] as const;

// Merapikan nama topik agar lebih mudah dibaca.
function formatTopic(topic: string): string {
  if (!topic) return "Umum";

  return topic
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

// Pencarian dilakukan pada field materi yang sudah diterima dari backend.
function matchesSearch(
  exercise: Exercise,
  keyword: string,
): boolean {
  if (!keyword) return true;

  const searchableText = [
    exercise.sentence_ja,
    exercise.reading_kana,
    exercise.romaji,
    exercise.translation,
    exercise.topic,
    exercise.jlpt_level,
  ]
    .filter(Boolean)
    .join(" ")
    .toLocaleLowerCase("id-ID");

  return searchableText.includes(keyword);
}

function ExerciseCard({
  exercise,
}: {
  exercise: Exercise;
}) {
  const sourceLabel = exercise.source?.provider
    ? `${exercise.source.provider}${
        exercise.source.license
          ? ` · ${exercise.source.license}`
          : ""
      }`
    : "KOTO learning content";

  return (
    <motion.article
      className="exercise-card"
      layout
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.22 }}
    >
      <div className="exercise-card-topline">
        <span
          className={`exercise-level level-${exercise.jlpt_level.toLowerCase()}`}
        >
          {exercise.jlpt_level}
        </span>

        <span className="exercise-topic">
          {formatTopic(exercise.topic)}
        </span>
      </div>

      <div className="exercise-sentence">
        {exercise.sentence_ja}
      </div>

      <div className="exercise-reading">
        {exercise.reading_kana || "Bacaan kana belum tersedia"}
      </div>

      {exercise.romaji && (
        <div className="exercise-romaji">
          {exercise.romaji}
        </div>
      )}

      <div className="exercise-translation">
        <span>ARTI BAHASA INDONESIA</span>
        <p>
          {exercise.translation || "Terjemahan belum tersedia."}
        </p>
      </div>

      <div className="exercise-card-footer">
        <span
          className="exercise-source"
          title={sourceLabel}
        >
          {sourceLabel}
        </span>

        <Link
          className="exercise-practice-link"
          to={`/latihan?exerciseId=${encodeURIComponent(exercise.id)}`}
          aria-label={`Latih kalimat ${exercise.sentence_ja}`}
        >
          Latih kalimat
          <ArrowUpRight size={15} />
        </Link>
      </div>
    </motion.article>
  );
}

export default function ExercisesPage() {
  const [level, setLevel] = useState("");
  const [topic, setTopic] = useState("");
  const [search, setSearch] = useState("");
  const [visibleCount, setVisibleCount] = useState(9);

  const deferredSearch = useDeferredValue(
    search.trim().toLocaleLowerCase("id-ID"),
  );

  // Backend belum menyediakan endpoint katalog topik, jadi pilihan topik diambil dari data materi.
  const topicIndexQuery = useQuery({
    queryKey: ["learning", "exercise-topic-index"],
    queryFn: ({ signal }) =>
      getExercises(
        {
          page: 1,
          pageSize: PAGE_SIZE,
        },
        signal,
      ),
    staleTime: 5 * 60_000,
  });

  // Pagination dan filter level/topik dijalankan langsung oleh Learning Service.
  const exercisesQuery = useInfiniteQuery({
    queryKey: [
      "learning",
      "exercises",
      level || "all",
      topic || "all",
    ],
    initialPageParam: 1,
    queryFn: ({ pageParam, signal }) =>
      getExercises(
        {
          page: pageParam,
          pageSize: PAGE_SIZE,
          level: level || undefined,
          topic: topic || undefined,
        },
        signal,
      ),
    getNextPageParam: (lastPage) =>
      lastPage.data.length === PAGE_SIZE
        ? lastPage.meta.page + 1
        : undefined,
    staleTime: 60_000,
  });

  // Mengembalikan jumlah kartu ke awal ketika filter berubah.
  useEffect(() => {
    setVisibleCount(9);
  }, [level, topic, deferredSearch]);

  const allExercises = useMemo(
    () =>
      exercisesQuery.data?.pages.flatMap(
        (page) => page.data,
      ) ?? [],
    [exercisesQuery.data],
  );

  const filteredExercises = useMemo(
    () =>
      allExercises.filter((exercise) =>
        matchesSearch(exercise, deferredSearch),
      ),
    [allExercises, deferredSearch],
  );

  const topicOptions = useMemo(() => {
    const values =
      topicIndexQuery.data?.data
        .map((exercise) => exercise.topic)
        .filter(Boolean) ?? [];

    return [...new Set(values)].sort((a, b) =>
      a.localeCompare(b, "id"),
    );
  }, [topicIndexQuery.data]);

  const visibleExercises = filteredExercises.slice(
    0,
    visibleCount,
  );

  const canShowLoadedItems =
    filteredExercises.length > visibleCount;

  const canFetchNextPage = Boolean(
    exercisesQuery.hasNextPage,
  );

  // Menambah kartu yang sudah dimuat sebelum meminta halaman API berikutnya.
  function showMore() {
    if (canShowLoadedItems) {
      setVisibleCount((count) => count + 9);
      return;
    }

    if (canFetchNextPage) {
      void exercisesQuery.fetchNextPage();
    }
  }

  return (
    <motion.div
      className="content-area exercises-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        duration: 0.28,
        ease: "easeOut",
      }}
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
        description="Pilih level JLPT, jelajahi berbagai topik, dan temukan kalimat baru untuk melatih kemampuan bahasa Jepangmu."
        visual={
          <motion.div
            className="section-hero-symbol"
            animate={{
              y: [0, -7, 0],
              rotate: [-4, 0, -4],
            }}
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

      <section
        className="exercise-toolbar"
        aria-label="Filter materi"
      >
        <div className="exercise-search">
          <Search size={17} />

          <input
            type="search"
            value={search}
            onChange={(event) =>
              setSearch(event.target.value)
            }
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

        <label className="exercise-topic-filter">
          <SlidersHorizontal size={15} />

          <select
            value={topic}
            onChange={(event) =>
              setTopic(event.target.value)
            }
            aria-label="Filter topik"
          >
            <option value="">Semua topik</option>

            {topicOptions.map((option) => (
              <option key={option} value={option}>
                {formatTopic(option)}
              </option>
            ))}
          </select>

          <ChevronDown
            size={14}
            aria-hidden="true"
          />
        </label>
      </section>

      <section
        className="exercise-level-filter"
        aria-label="Filter JLPT"
      >
        <span className="exercise-filter-label">
          LEVEL JLPT
        </span>

        <div className="exercise-level-options">
          <button
            type="button"
            className={!level ? "is-selected" : ""}
            onClick={() => setLevel("")}
            aria-pressed={!level}
          >
            Semua
          </button>

          {LEVELS.map((item) => (
            <button
              key={item}
              type="button"
              className={level === item ? "is-selected" : ""}
              onClick={() => setLevel(item)}
              aria-pressed={level === item}
            >
              {item}
            </button>
          ))}
        </div>
      </section>

      <div className="exercise-results-heading">
        <div>
          <h2>Kalimat latihan</h2>

          <p>
            {exercisesQuery.isPending
              ? "Mengambil materi…"
              : `${filteredExercises.length} materi cocok dari ${allExercises.length} materi yang dimuat`}
          </p>
        </div>
      </div>

      {exercisesQuery.isPending ? (
        <div
          className="exercise-grid"
          aria-label="Memuat materi"
        >
          {Array.from({ length: 6 }, (_, index) => (
            <div
              className="exercise-skeleton"
              key={index}
            >
              <span />
              <span />
              <span />
              <span />
            </div>
          ))}
        </div>
      ) : exercisesQuery.isError ? (
        <div
          className="exercise-state exercise-state-error"
          role="alert"
        >
          <BookOpenText size={25} />

          <strong>Materi belum dapat dimuat.</strong>

          <p>
            {getExerciseErrorMessage(exercisesQuery.error)}
          </p>

          <button
            type="button"
            onClick={() => void exercisesQuery.refetch()}
          >
            Coba lagi
          </button>
        </div>
      ) : visibleExercises.length === 0 ? (
        <div className="exercise-state">
          <Search size={25} />

          <strong>Tidak ada kalimat yang cocok.</strong>

          <p>
            Ubah kata pencarian atau pilih level dan topik yang berbeda.
          </p>

          {canFetchNextPage && (
            <button
              type="button"
              onClick={() =>
                void exercisesQuery.fetchNextPage()
              }
              disabled={exercisesQuery.isFetchingNextPage}
            >
              {exercisesQuery.isFetchingNextPage
                ? "Memuat materi…"
                : "Cari di batch berikutnya"}
            </button>
          )}
        </div>
      ) : (
        <>
          <div className="exercise-grid">
            {visibleExercises.map((exercise) => (
              <ExerciseCard
                key={exercise.id}
                exercise={exercise}
              />
            ))}
          </div>

          {(canShowLoadedItems || canFetchNextPage) && (
            <div className="exercise-load-more">
              <button
                type="button"
                onClick={showMore}
                disabled={exercisesQuery.isFetchingNextPage}
              >
                {exercisesQuery.isFetchingNextPage ? (
                  <>
                    <LoaderCircle
                      size={16}
                      className="is-spinning"
                    />
                    Mengambil materi…
                  </>
                ) : canShowLoadedItems ? (
                  "Tampilkan lebih banyak"
                ) : (
                  "Muat batch materi berikutnya"
                )}
              </button>
            </div>
          )}
        </>
      )}

      <p className="exercise-data-note">
        Pencarian menelusuri materi yang sudah dimuat. Data yang tampil
        mengikuti materi aktif dan telah lolos pemeriksaan di Learning Service.
      </p>
    </motion.div>
  );
}
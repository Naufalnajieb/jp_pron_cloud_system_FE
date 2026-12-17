import { useMemo, useState } from "react";
import { useQueries, useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";

import {
  Activity,
  ArrowLeft,
  ArrowRight,
  Award,
  CalendarDays,
  ChartNoAxesCombined,
  CheckCircle2,
  Clock3,
  LoaderCircle,
  RefreshCw,
  Target,
  TrendingUp,
} from "lucide-react";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

import SectionHero from "../../components/ui/SectionHero";
import { getExerciseByID } from "../exercises/exerciseService";
import type { Exercise } from "../exercises/exercise.types";

import {
  getProgressErrorMessage,
  getProgressHistory,
  getProgressSummary,
} from "./progressService";
import type { ScoreHistoryItem } from "./progress.types";

import "./ProgressPage.css";

const HISTORY_PAGE_SIZE = 10;
const JLPT_ORDER = ["N5", "N4", "N3", "N2", "N1"];

function formatScore(value?: number | null): string {
  return typeof value === "number" && Number.isFinite(value)
    ? Math.round(value).toString()
    : "—";
}

function formatDate(
  value?: string | null,
  includeTime = true,
): string {
  if (!value) return "Belum tersedia";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Tanggal tidak tersedia";
  }

  return new Intl.DateTimeFormat(
    "id-ID",
    includeTime
      ? {
          day: "numeric",
          month: "short",
          year: "numeric",
          hour: "2-digit",
          minute: "2-digit",
        }
      : {
          day: "numeric",
          month: "short",
        },
  ).format(date);
}

function formatTopic(topic?: string): string {
  if (!topic) return "Topik belum tersedia";

  return topic
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

interface HistoryCardProps {
  item: ScoreHistoryItem;
  exercise?: Exercise;
  index: number;
}

function HistoryCard({
  item,
  exercise,
  index,
}: HistoryCardProps) {
  const score = Math.max(
    0,
    Math.min(100, item.pronunciation_score),
  );

  return (
    <motion.article
      className="progress-history-card"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: index * 0.035,
        duration: 0.22,
      }}
    >
      <div className="progress-history-main">
        <div className="progress-history-tags">
          <span className="progress-history-level">
            {exercise?.jlpt_level || "JLPT —"}
          </span>

          <span className="progress-history-topic">
            {formatTopic(exercise?.topic)}
          </span>
        </div>

        <h3 lang="ja">
          {exercise?.sentence_ja ||
            `Latihan ${item.exercise_id.slice(0, 8)}`}
        </h3>

        {exercise?.reading_kana && (
          <p className="progress-history-kana" lang="ja">
            {exercise.reading_kana}
          </p>
        )}

        {exercise?.translation && (
          <p className="progress-history-translation">
            {exercise.translation}
          </p>
        )}

        {item.recognized_text?.trim() && (
          <p className="progress-history-recognized" lang="ja">
            Teks terdeteksi: {item.recognized_text}
          </p>
        )}

        <span className="progress-history-date">
          <CalendarDays size={12} />
          {formatDate(item.processed_at || item.submitted_at)}
        </span>
      </div>

      <div
        className="progress-history-score"
        aria-label={`Skor ${Math.round(score)} dari 100`}
      >
        <strong>{Math.round(score)}</strong>
        <span>/100</span>

        <div className="progress-history-track">
          <span style={{ width: `${score}%` }} />
        </div>
      </div>
    </motion.article>
  );
}

export default function ProgressPage() {
  const [offset, setOffset] = useState(0);

  const summaryQuery = useQuery({
    queryKey: ["progress", "summary"],
    queryFn: ({ signal }) => getProgressSummary(signal),
    staleTime: 20_000,
  });

  const historyQuery = useQuery({
    queryKey: ["progress", "history", offset],
    queryFn: ({ signal }) =>
      getProgressHistory(HISTORY_PAGE_SIZE, offset, signal),
    staleTime: 20_000,
    placeholderData: (previousData) => previousData,
  });

  const summary = summaryQuery.data;
  const historyItems = historyQuery.data?.items ?? [];

  // Setiap exercise hanya diminta sekali walaupun muncul di beberapa riwayat.
  const exerciseIDs = useMemo(
    () => [
      ...new Set(
        historyItems.map((item) => item.exercise_id),
      ),
    ],
    [historyItems],
  );

  // Mengambil informasi kalimat dan JLPT melalui Learning Service.
  const exerciseQueries = useQueries({
    queries: exerciseIDs.map((exerciseID) => ({
      queryKey: ["learning", "exercise", exerciseID],
      queryFn: ({ signal }: { signal: AbortSignal }) =>
        getExerciseByID(exerciseID, signal),
      staleTime: 5 * 60_000,
    })),
  });

  const exerciseByID = useMemo(() => {
    const result = new Map<string, Exercise>();

    exerciseIDs.forEach((exerciseID, index) => {
      const exercise = exerciseQueries[index]?.data;

      if (exercise) {
        result.set(exerciseID, exercise);
      }
    });

    return result;
  }, [exerciseIDs, exerciseQueries]);

  // Grafik diurutkan berdasarkan waktu pemrosesan assessment.
  const scoreChartData = useMemo(() => {
    return [...historyItems]
      .sort((first, second) => {
        const firstDate = new Date(
          first.processed_at || first.submitted_at,
        ).getTime();

        const secondDate = new Date(
          second.processed_at || second.submitted_at,
        ).getTime();

        return firstDate - secondDate;
      })
      .map((item) => ({
        date: formatDate(
          item.processed_at || item.submitted_at,
          false,
        ),
        score: Math.max(
          0,
          Math.min(100, item.pronunciation_score),
        ),
      }));
  }, [historyItems]);

  // Distribusi level hanya dihitung dari riwayat yang sedang dimuat.
  const levelBreakdown = useMemo(() => {
    const grouped = new Map<
      string,
      { total: number; count: number }
    >();

    historyItems.forEach((item) => {
      const level =
        exerciseByID.get(item.exercise_id)?.jlpt_level;

      if (!level) return;

      const current = grouped.get(level) || {
        total: 0,
        count: 0,
      };

      current.total += item.pronunciation_score;
      current.count += 1;

      grouped.set(level, current);
    });

    return [...grouped.entries()]
      .map(([level, value]) => ({
        level,
        count: value.count,
        average: value.total / value.count,
      }))
      .sort((first, second) => {
        return (
          JLPT_ORDER.indexOf(first.level) -
          JLPT_ORDER.indexOf(second.level)
        );
      });
  }, [exerciseByID, historyItems]);

  const stats = [
    {
      label: "Total sesi",
      value: summary
        ? String(summary.total_sessions)
        : summaryQuery.isPending
          ? "…"
          : "—",
      detail: summary
        ? `${summary.completed_sessions} sesi selesai`
        : "Menunggu data backend",
      icon: Activity,
      tone: "violet",
    },
    {
      label: "Assessment selesai",
      value: summary
        ? String(summary.completed_assessments)
        : summaryQuery.isPending
          ? "…"
          : "—",
      detail: summary
        ? `dari ${summary.total_assessments} penilaian`
        : "Menunggu data backend",
      icon: CheckCircle2,
      tone: "mint",
    },
    {
      label: "Rata-rata skor",
      value: formatScore(summary?.average_pronunciation_score),
      detail: "Skala penilaian 0–100",
      icon: Target,
      tone: "coral",
    },
    {
      label: "Skor tertinggi",
      value: formatScore(summary?.highest_pronunciation_score),
      detail: "Nilai terbaik tersimpan",
      icon: Award,
      tone: "yellow",
    },
  ];

  const hasError =
    summaryQuery.isError || historyQuery.isError;

  const canGoNext =
    historyItems.length === HISTORY_PAGE_SIZE;

  return (
    <motion.div
      className="content-area progress-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      <SectionHero
        eyebrow="YOUR LEARNING JOURNEY"
        title={
          <>
            Lihat perkembanganmu,
            <br />
            selangkah demi selangkah.
          </>
        }
        description="Pantau hasil latihan, lihat pola skor, dan temukan level yang masih perlu kamu latih."
        visual={
          <motion.div
            className="section-hero-symbol"
            animate={{ y: [0, -7, 0], rotate: [-4, 0, -4] }}
            transition={{
              duration: 4.4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            進
          </motion.div>
        }
      />

      {hasError && (
        <div className="progress-api-alert" role="alert">
          <Activity size={16} />

          <span>
            {getProgressErrorMessage(
              summaryQuery.error || historyQuery.error,
            )}
          </span>

          <button
            type="button"
            onClick={() => {
              void summaryQuery.refetch();
              void historyQuery.refetch();
            }}
          >
            <RefreshCw size={13} />
            Coba lagi
          </button>
        </div>
      )}

      <section
        className="progress-stats-grid"
        aria-label="Ringkasan perkembangan"
      >
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.article
              className="progress-stat-card"
              key={stat.label}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: index * 0.05,
                duration: 0.23,
              }}
            >
              <div className={`progress-stat-icon ${stat.tone}`}>
                <Icon size={19} />
              </div>

              <div className="progress-stat-copy">
                <span>{stat.label}</span>
                <strong>{stat.value}</strong>
                <small>{stat.detail}</small>
              </div>
            </motion.article>
          );
        })}
      </section>

      <section className="progress-main-grid">
        <article className="progress-panel">
          <div className="progress-panel-heading">
            <div>
              <h2>Perkembangan skor</h2>
              <p>Hasil penilaian pada halaman riwayat ini</p>
            </div>

            <TrendingUp size={18} color="#8275f5" />
          </div>

          {historyQuery.isPending ? (
            <div className="progress-chart-state">
              <LoaderCircle
                className="progress-spinner"
                size={20}
              />
              Memuat riwayat penilaian…
            </div>
          ) : scoreChartData.length === 0 ? (
            <div className="progress-chart-state progress-chart-empty">
              <span>
                <ChartNoAxesCombined size={23} />
              </span>

              <strong>Belum ada skor untuk ditampilkan.</strong>

              <p>
                Selesaikan satu sesi speaking. Hasilnya akan muncul
                sebagai titik pertama pada grafik ini.
              </p>
            </div>
          ) : (
            <div className="progress-chart-wrap">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={scoreChartData}
                  margin={{
                    top: 10,
                    right: 10,
                    left: -22,
                    bottom: 0,
                  }}
                >
                  <defs>
                    <linearGradient
                      id="kotoProgressGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="0%"
                        stopColor="#8275f5"
                        stopOpacity={0.27}
                      />
                      <stop
                        offset="100%"
                        stopColor="#8275f5"
                        stopOpacity={0.015}
                      />
                    </linearGradient>
                  </defs>

                  <CartesianGrid
                    stroke="var(--koto-chart-grid)"
                    strokeDasharray="4 5"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: "var(--koto-muted)",
                      fontSize: 9,
                    }}
                    dy={9}
                  />

                  <YAxis domain={[0, 100]} hide />

                  <Tooltip
                    formatter={(value) => [
                      typeof value === "number"
                        ? `${Math.round(value)}/100`
                        : "—",
                      "Skor",
                    ]}
                    contentStyle={{
                      border: "1px solid var(--koto-border)",
                      borderRadius: 11,
                      background: "var(--koto-surface)",
                      color: "var(--koto-text)",
                      fontSize: 10,
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#8275f5"
                    strokeWidth={2.7}
                    fill="url(#kotoProgressGradient)"
                    activeDot={{ r: 5, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          )}
        </article>

        <article className="progress-panel">
          <div className="progress-panel-heading">
            <div>
              <h2>Per level JLPT</h2>
              <p>Rata-rata dari riwayat yang dimuat</p>
            </div>

            <ChartNoAxesCombined size={18} color="#8275f5" />
          </div>

          {levelBreakdown.length === 0 ? (
            <div className="progress-level-empty">
              Level akan muncul setelah data materi dapat
              dicocokkan dengan riwayat latihan.
            </div>
          ) : (
            <div className="progress-level-list">
              {levelBreakdown.map((item) => {
                const average = Math.max(
                  0,
                  Math.min(100, item.average),
                );

                return (
                  <div
                    className="progress-level-row"
                    key={item.level}
                  >
                    <div className="progress-level-row-heading">
                      <strong>{item.level}</strong>

                      <span>
                        {Math.round(average)}
                        <small> · {item.count} sesi</small>
                      </span>
                    </div>

                    <div className="progress-level-track">
                      <span
                        style={{ width: `${average}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          <p className="progress-level-note">
            Klasifikasi menggunakan level dari Learning Service.
            Level yang tidak tersedia tidak ditebak dari skor.
          </p>
        </article>
      </section>

      <section className="progress-history-section">
        <div className="progress-history-heading">
          <div>
            <h2>Riwayat latihan</h2>
            <p>Hasil assessment terbaru dari Progress Service</p>
          </div>

          <span className="progress-history-count">
            {historyItems.length} hasil dimuat
          </span>
        </div>

        {historyQuery.isPending ? (
          <div className="progress-history-state">
            <LoaderCircle
              size={19}
              className="progress-spinner"
            />
            Memuat riwayat…
          </div>
        ) : historyItems.length === 0 ? (
          <div className="progress-history-state">
            <Clock3 size={25} />
            <strong>Belum ada riwayat latihan.</strong>
            <p>
              Setelah satu assessment selesai, hasil latihan
              akan tersimpan di sini.
            </p>
          </div>
        ) : (
          <div className="progress-history-list">
            {historyItems.map((item, index) => (
              <HistoryCard
                key={item.id}
                item={item}
                exercise={exerciseByID.get(item.exercise_id)}
                index={index}
              />
            ))}
          </div>
        )}

        <div className="progress-pagination">
          <button
            type="button"
            onClick={() =>
              setOffset((current) =>
                Math.max(0, current - HISTORY_PAGE_SIZE),
              )
            }
            disabled={offset === 0 || historyQuery.isFetching}
          >
            <ArrowLeft size={14} />
            Sebelumnya
          </button>

          <span>
            Halaman {Math.floor(offset / HISTORY_PAGE_SIZE) + 1}
          </span>

          <button
            type="button"
            onClick={() =>
              setOffset((current) => current + HISTORY_PAGE_SIZE)
            }
            disabled={!canGoNext || historyQuery.isFetching}
          >
            Berikutnya
            <ArrowRight size={14} />
          </button>
        </div>
      </section>

      <footer className="progress-footnote">
        <Clock3 size={13} />
        Aktivitas terakhir: {formatDate(summary?.last_practice_at)}
      </footer>
    </motion.div>
  );
}
import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Link } from "react-router";
import {
  Activity,
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  CheckCircle2,
  Clock3,
  Flame,
  RefreshCw,
  Sparkles,
  Target,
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

import { getRandomExercise } from "../exercises/exerciseService";
import {
  getProgressErrorMessage,
  getProgressHistory,
  getProgressSummary,
} from "../progress/progressService";

import "./DashboardPage.css";

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

function formatScore(value?: number | null): string {
  return typeof value === "number" && Number.isFinite(value)
    ? String(Math.round(value))
    : "—";
}

function formatLastPractice(value?: string | null): string {
  if (!value) return "Belum ada aktivitas";

  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Tanggal tidak tersedia";
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

export default function DashboardPage() {
  const summaryQuery = useQuery({
    queryKey: ["progress", "summary"],
    queryFn: ({ signal }) => getProgressSummary(signal),
    staleTime: 20_000,
  });

  const historyQuery = useQuery({
    queryKey: ["progress", "history", "dashboard"],
    queryFn: ({ signal }) => getProgressHistory(50, 0, signal),
    staleTime: 20_000,
  });

  const focusQuery = useQuery({
    queryKey: ["learning", "daily-focus"],
    queryFn: ({ signal }) => getRandomExercise(signal),
    staleTime: 5 * 60_000,
  });

  const summary = summaryQuery.data;
  const history = historyQuery.data?.items ?? [];
  const focus = focusQuery.data;

  const weeklyScores = useMemo(() => {
    const today = new Date();

    return Array.from({ length: 7 }, (_, index) => {
      const date = new Date(today);

      date.setDate(today.getDate() - (6 - index));

      const key = localDateKey(date);

      const scores = history
        .filter((item) => {
          const itemDate = new Date(
            item.processed_at || item.submitted_at,
          );

          return (
            Number.isFinite(itemDate.getTime()) &&
            localDateKey(itemDate) === key
          );
        })
        .map((item) => item.pronunciation_score)
        .filter((score) => Number.isFinite(score));

      const average = scores.length
        ? scores.reduce((sum, score) => sum + score, 0) /
          scores.length
        : null;

      return {
        day: new Intl.DateTimeFormat("id-ID", {
          weekday: "short",
        }).format(date),

        score: average === null ? null : Math.round(average),
        attempts: scores.length,
      };
    });
  }, [history]);

  const hasWeeklyScores = weeklyScores.some(
    (item) => item.score !== null,
  );

  const todayLabel = new Intl.DateTimeFormat("id-ID", {
    weekday: "long",
    day: "numeric",
    month: "long",
  }).format(new Date());

  const stats = [
    {
      label: "Total sesi",
      value: summary
        ? String(summary.total_sessions)
        : summaryQuery.isPending
          ? "…"
          : "—",
      suffix: "sesi",
      icon: AudioLines,
      tone: "violet",
    },
    {
      label: "Sesi selesai",
      value: summary
        ? String(summary.completed_sessions)
        : summaryQuery.isPending
          ? "…"
          : "—",
      suffix: "selesai",
      icon: CheckCircle2,
      tone: "mint",
    },
    {
      label: "Rata-rata skor",
      value: summary
        ? formatScore(summary.average_pronunciation_score)
        : summaryQuery.isPending
          ? "…"
          : "—",
      suffix: "/100",
      icon: Target,
      tone: "coral",
    },
  ];

  const hasError =
    summaryQuery.isError || historyQuery.isError;

  const error = summaryQuery.error ?? historyQuery.error;

  return (
    <motion.div
      className="content-area dashboard-page"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.32, ease: "easeOut" }}
    >
      <header className="dashboard-heading">
        <div className="page-eyebrow">
          {todayLabel.toUpperCase()} · KOTO SPACE
        </div>

        <h1 className="page-title">
          こんにちは, learner! <span>✦</span>
        </h1>

        <p className="page-description">
          Setiap kalimat yang kamu ucapkan adalah langkah kecil
          menuju pelafalan Jepang yang lebih percaya diri.
        </p>
      </header>

      <section className="dashboard-hero">
        <div className="dashboard-hero-copy">
          <div className="dashboard-hero-kicker">
            <Sparkles size={14} />
            YOUR NEXT LITTLE ADVENTURE
          </div>

          <h2>
            Belajar Jepang,
            <br />
            satu suara setiap hari.
          </h2>

          <p>
            Latih kalimat, dengarkan kembali suaramu, dan amati
            perkembangan yang benar-benar tercatat.
          </p>

          <div className="dashboard-hero-actions">
            <Link
              to="/latihan"
              className="dashboard-button dashboard-button-primary"
            >
              Mulai latihan
              <ArrowRight size={16} />
            </Link>

            <Link
              to="/materi"
              className="dashboard-button dashboard-button-ghost"
            >
              Jelajahi materi
              <BookOpen size={15} />
            </Link>
          </div>
        </div>

        <div className="dashboard-hero-art" aria-hidden="true">
          <div className="dashboard-hero-orbit dashboard-orbit-one" />
          <div className="dashboard-hero-orbit dashboard-orbit-two" />

          <motion.div
            className="dashboard-hero-kanji"
            animate={{
              y: [0, -9, 0],
              rotate: [-7, -3, -7],
            }}
            transition={{
              duration: 4.2,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            声
          </motion.div>

          <span className="dashboard-hero-character character-one">
            あ
          </span>

          <span className="dashboard-hero-character character-two">
            話
          </span>
        </div>
      </section>

      {hasError && (
        <div className="dashboard-api-alert" role="alert">
          <Activity size={17} />

          <span>
            {getProgressErrorMessage(error)}
          </span>

          <button
            type="button"
            onClick={() => {
              void summaryQuery.refetch();
              void historyQuery.refetch();
            }}
          >
            <RefreshCw size={14} />
            Coba lagi
          </button>
        </div>
      )}

      <section
        className="dashboard-stats"
        aria-label="Ringkasan progres"
      >
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.article
              key={stat.label}
              className="dashboard-stat-card"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: index * 0.07,
                duration: 0.28,
              }}
            >
              <div className={`dashboard-stat-icon ${stat.tone}`}>
                <Icon size={20} />
              </div>

              <div className="dashboard-stat-copy">
                <span>{stat.label}</span>

                <strong>
                  {stat.value}
                  <small>{stat.suffix}</small>
                </strong>
              </div>

              <ArrowUpRight
                className="dashboard-stat-trend"
                size={17}
              />
            </motion.article>
          );
        })}
      </section>

      <section className="dashboard-lower-grid">
        <article className="dashboard-panel dashboard-activity-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-eyebrow">
                YOUR PERFORMANCE
              </span>

              <h2>Skor tujuh hari terakhir</h2>

              <p>
                Rata-rata skor dari assessment yang selesai setiap hari.
              </p>
            </div>

            <span className="dashboard-panel-period">
              7 HARI
            </span>
          </div>

          <div className="dashboard-chart-wrap">
            {historyQuery.isPending ? (
              <div className="dashboard-chart-state">
                Memuat aktivitas…
              </div>
            ) : hasWeeklyScores ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={weeklyScores}
                  margin={{
                    top: 10,
                    right: 8,
                    left: -22,
                    bottom: 0,
                  }}
                >
                  <defs>
                    <linearGradient
                      id="kotoWeeklyScore"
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
                    stroke="#efedf5"
                    strokeDasharray="4 5"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: "#9294a6",
                      fontSize: 10,
                    }}
                    dy={9}
                  />

                  <YAxis domain={[0, 100]} hide />

                  <Tooltip
                    formatter={(value) => [
                      typeof value === "number"
                        ? `${value}/100`
                        : "Belum ada skor",
                      "Rata-rata",
                    ]}
                    contentStyle={{
                      border: "1px solid #eceaf5",
                      borderRadius: 12,
                      fontSize: 11,
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#8275f5"
                    strokeWidth={3}
                    fill="url(#kotoWeeklyScore)"
                    connectNulls={false}
                    activeDot={{
                      r: 5,
                      strokeWidth: 0,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="dashboard-chart-state dashboard-chart-empty">
                <div className="dashboard-empty-mark">
                  <Target size={22} />
                </div>

                <strong>
                  Belum ada skor untuk ditampilkan.
                </strong>

                <span>
                  Selesaikan latihan pertamamu untuk mulai membangun grafik.
                </span>

                <Link to="/latihan">
                  Mulai latihan <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </div>

          <div className="dashboard-activity-footnote">
            <Flame size={15} />
            Konsistensi lebih penting daripada durasi.
          </div>
        </article>

        <article className="dashboard-panel dashboard-focus-panel">
          <div className="dashboard-panel-heading">
            <div>
              <span className="dashboard-panel-eyebrow">
                DAILY FOCUS
              </span>

              <h2>Satu kalimat hari ini</h2>

              <p>Materi acak dari Learning Service.</p>
            </div>

            <span className="dashboard-focus-spark">
              <Sparkles size={17} />
            </span>
          </div>

          {focusQuery.isPending ? (
            <div className="dashboard-focus-state">
              Menyiapkan kalimat…
            </div>
          ) : focusQuery.isError || !focus ? (
            <div className="dashboard-focus-state">
              <BookOpen size={22} />

              <strong>Materi belum tersedia.</strong>

              <span>
                Pastikan sudah ada kalimat aktif dan tervalidasi di backend.
              </span>
            </div>
          ) : (
            <div className="dashboard-focus-card">
              <div className="dashboard-focus-meta">
                <span>{focus.jlpt_level || "Japanese"}</span>
                <span>{focus.topic || "General"}</span>
              </div>

              <div className="dashboard-focus-japanese">
                {focus.sentence_ja}
              </div>

              <div className="dashboard-focus-kana">
                {focus.reading_kana || "Bacaan kana belum tersedia"}
              </div>

              <div className="dashboard-focus-romaji">
                {focus.romaji || ""}
              </div>

              <p>
                {focus.translation || "Terjemahan belum tersedia."}
              </p>
            </div>
          )}

          {focus && (
            <Link
              to={`/latihan?exerciseId=${encodeURIComponent(focus.id)}`}
              className="dashboard-panel-link"
            >
              Latih kalimat ini
              <ArrowRight size={14} />
            </Link>
          )}
        </article>
      </section>

      <footer className="dashboard-footnote">
        <Clock3 size={13} />
        Aktivitas terakhir: {formatLastPractice(summary?.last_practice_at)}.
        Data ditampilkan dari Progress Service.
      </footer>
    </motion.div>
  );
}
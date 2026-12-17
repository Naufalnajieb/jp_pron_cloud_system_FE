import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Link } from "react-router";
import SectionHero from "../../components/ui/SectionHero";
import {
  Activity,
  ArrowRight,
  AudioLines,
  BookOpen,
  CheckCircle2,
  Clock3,
  Flame,
  RefreshCw,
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

// Membuat kunci tanggal lokal agar aktivitas dikelompokkan sesuai waktu pengguna.
function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");

  return `${year}-${month}-${day}`;
}

// Menghindari tampilan skor palsu ketika belum ada assessment.
function formatScore(value?: number | null): string {
  return typeof value === "number" && Number.isFinite(value)
    ? String(Math.round(value))
    : "—";
}

// Menampilkan waktu latihan terakhir dalam format lokal Indonesia.
function formatLastPractice(value?: string | null): string {
  if (!value) return "Belum ada sesi latihan";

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
    queryKey: ["learning", "dashboard-focus"],
    queryFn: ({ signal }) => getRandomExercise(signal),
    staleTime: 5 * 60_000,
  });

  const summary = summaryQuery.data;
  const history = historyQuery.data?.items ?? [];
  const focus = focusQuery.data;

  // Mengelompokkan skor assessment berdasarkan tanggal lokal pengguna.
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
        ? scores.reduce((sum, score) => sum + score, 0) / scores.length
        : null;

      return {
        day: new Intl.DateTimeFormat("id-ID", {
          weekday: "short",
        }).format(date),
        score: average === null ? null : Math.round(average),
      };
    });
  }, [history]);

  const hasWeeklyScores = weeklyScores.some(
    (item) => item.score !== null,
  );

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

  const hasProgressError =
    summaryQuery.isError || historyQuery.isError;

  const progressError =
    summaryQuery.error ?? historyQuery.error;

  return (
    <motion.div
      className="content-area dashboard-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28, ease: "easeOut" }}
    >
      <h1 className="dashboard-greeting">
        こんにちは, learner!
      </h1>

      <SectionHero
        eyebrow="YOUR NEXT LITTLE ADVENTURE"
        title={
          <>
            Belajar Jepang,
            <br />
            satu langkah setiap hari.
          </>
        }
        description="Asah pelafalanmu, pelajari kalimat baru, dan temukan progres kecil yang membuatmu semakin percaya diri."
        actions={
          <>
            <Link to="/practice" className="section-hero-button primary">
              Mulai latihan
              <ArrowRight size={16} />
            </Link>

            <Link to="/materi" className="section-hero-button secondary">
              Jelajahi materi
              <BookOpen size={16} />
            </Link>
          </>
        }
        visual={
          <motion.div
            className="section-hero-symbol"
            animate={{
              y: [0, -8, 0],
              rotate: [-5, -2, -5],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            話
          </motion.div>
        }
      />

      {hasProgressError && (
        <div className="dashboard-api-alert" role="alert">
          <Activity size={17} />

          <span>{getProgressErrorMessage(progressError)}</span>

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
        aria-label="Ringkasan latihan"
      >
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.article
              key={stat.label}
              className="dashboard-stat-card"
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: index * 0.06,
                duration: 0.25,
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
            </motion.article>
          );
        })}
      </section>

      <section className="dashboard-content-grid">
        <article className="dashboard-panel dashboard-activity-panel">
          <div className="dashboard-panel-heading">
            <h2>Skor latihan</h2>
            <span className="dashboard-panel-period">7 HARI</span>
          </div>

          <div className="dashboard-chart-wrap">
            {historyQuery.isPending ? (
              <div className="dashboard-chart-state">
                Memuat riwayat latihan…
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
                        stopOpacity={0.28}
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
                    dataKey="day"
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: "var(--koto-muted)",
                      fontSize: 10,
                    }}
                    dy={9}
                  />

                  <YAxis domain={[0, 100]} hide />

                  <Tooltip
                    formatter={(value) => [
                      typeof value === "number" ? `${value}/100` : "—",
                      "Rata-rata skor",
                    ]}
                    contentStyle={{
                      border: "1px solid var(--koto-border)",
                      borderRadius: 12,
                      background: "var(--koto-surface)",
                      color: "var(--koto-text)",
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
                    activeDot={{ r: 5, strokeWidth: 0 }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="dashboard-chart-state dashboard-chart-empty">
                <span className="dashboard-empty-mark">
                  <Target size={22} />
                </span>

                <strong>Belum ada skor latihan.</strong>

                <span>
                  Selesaikan satu sesi Practice untuk mulai melihat
                  perkembanganmu di sini.
                </span>

                <Link to="/practice">
                  Mulai latihan
                  <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </div>

          <div className="dashboard-activity-footnote">
            <Flame size={15} />
            Rata-rata skor dihitung dari assessment yang selesai.
          </div>
        </article>

        <article className="dashboard-panel dashboard-focus-panel">
          <div className="dashboard-panel-heading">
            <h2>Kalimat latihan</h2>
            <BookOpen size={18} color="#8275f5" />
          </div>

          {focusQuery.isPending ? (
            <div className="dashboard-focus-state">
              Mengambil kalimat dari Learning Service…
            </div>
          ) : focusQuery.isError || !focus ? (
            <div className="dashboard-focus-state">
              <strong>Materi belum tersedia.</strong>

              <span>
                Learning Service belum mengembalikan kalimat yang
                dapat digunakan.
              </span>

              <button
                type="button"
                onClick={() => void focusQuery.refetch()}
              >
                <RefreshCw size={14} />
                Muat ulang
              </button>
            </div>
          ) : (
            <>
              <div className="dashboard-focus-card">
                <div className="dashboard-focus-meta">
                  <span>{focus.jlpt_level || "Japanese"}</span>
                  <span>{focus.topic || "General"}</span>
                </div>

                <p className="dashboard-focus-japanese">
                  {focus.sentence_ja}
                </p>

                <p className="dashboard-focus-kana">
                  {focus.reading_kana || "Bacaan kana belum tersedia"}
                </p>

                {focus.romaji && (
                  <p className="dashboard-focus-romaji">
                    {focus.romaji}
                  </p>
                )}

                {focus.translation && (
                  <p className="dashboard-focus-translation">
                    {focus.translation}
                  </p>
                )}
              </div>

              <Link to="/materi" className="dashboard-panel-link">
                Jelajahi materi
                <ArrowRight size={14} />
              </Link>
            </>
          )}
        </article>
      </section>

      <footer className="dashboard-footnote">
        <Clock3 size={13} />
        Latihan terakhir: {formatLastPractice(summary?.last_practice_at)}
      </footer>
    </motion.div>
  );
}
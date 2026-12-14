import { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { motion } from "motion/react";
import { Link } from "react-router";

import {
  Activity,
  ArrowRight,
  AudioLines,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Target,
  Trophy,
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

import ModuleIntro from "../../components/ui/ModuleIntro";

import {
  getProgressErrorMessage,
  getProgressHistory,
  getProgressSummary,
} from "./progressService";

import type { ScoreHistoryItem } from "./progress.types";

import "./ProgressPage.css";

function formatScore(value?: number | null): string {
  return typeof value === "number" &&
    Number.isFinite(value)
    ? String(Math.round(value))
    : "—";
}

function formatDate(value: string): string {
  const date = new Date(value);

  if (!Number.isFinite(date.getTime())) {
    return "Tanggal tidak tersedia";
  }

  return new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  }).format(date);
}

function HistoryRow({
  item,
  index,
}: {
  item: ScoreHistoryItem;
  index: number;
}) {
  const score = Math.max(
    0,
    Math.min(100, item.pronunciation_score),
  );

  const recognizedText = item.recognized_text?.trim();

  return (
    <motion.article
      className="progress-history-row"
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{
        delay: Math.min(index * 0.025, 0.18),
        duration: 0.22,
      }}
    >
      <div className="progress-history-score">
        <strong>{Math.round(score)}</strong>
        <span>/100</span>
      </div>

      <div className="progress-history-main">
        <div className="progress-history-title-line">
          <strong>Pronunciation practice</strong>

          <time>
            {formatDate(item.processed_at || item.submitted_at)}
          </time>
        </div>

        <p>
          {recognizedText
            ? `Teks terdeteksi: “${recognizedText}”`
            : "Teks hasil pengenalan tidak tersedia untuk percobaan ini."}
        </p>

        <small>
          Exercise · {item.exercise_id.slice(0, 8)}
        </small>
      </div>

      <div
        className="progress-history-bar"
        aria-label={`Skor ${Math.round(score)} dari 100`}
      >
        <span style={{ width: `${score}%` }} />
      </div>
    </motion.article>
  );
}

export default function ProgressPage() {
  const summaryQuery = useQuery({
    queryKey: ["progress", "summary"],
    queryFn: ({ signal }) => getProgressSummary(signal),
    staleTime: 20_000,
  });

  const historyQuery = useQuery({
    queryKey: ["progress", "history", "page"],
    queryFn: ({ signal }) => getProgressHistory(50, 0, signal),
    staleTime: 20_000,
  });

  const summary = summaryQuery.data;
  const history = historyQuery.data?.items ?? [];

  const chartData = useMemo(
    () =>
      [...history].reverse().map((item) => {
        const date = new Date(
          item.processed_at || item.submitted_at,
        );

        return {
          date: Number.isFinite(date.getTime())
            ? new Intl.DateTimeFormat("id-ID", {
                day: "numeric",
                month: "short",
              }).format(date)
            : "—",

          score: Math.round(item.pronunciation_score),
        };
      }),
    [history],
  );

  const completionRate =
    summary && summary.total_sessions > 0
      ? Math.round(
          (summary.completed_sessions /
            summary.total_sessions) * 100,
        )
      : null;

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
      suffix: "sesi",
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
    {
      label: "Skor tertinggi",
      value: summary
        ? formatScore(summary.highest_pronunciation_score)
        : summaryQuery.isPending
          ? "…"
          : "—",
      suffix: "/100",
      icon: Trophy,
      tone: "sun",
    },
  ];

  const hasError =
    summaryQuery.isError || historyQuery.isError;

  const error =
    summaryQuery.error ?? historyQuery.error;

  function retryQueries() {
    void summaryQuery.refetch();
    void historyQuery.refetch();
  }

  return (
    <motion.div
      className="content-area progress-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <ModuleIntro
        eyebrow="YOUR JOURNEY"
        title="Look how far you've come."
        description="Pantau aktivitas, hasil assessment, dan perkembangan pelafalan dari sesi yang benar-benar tercatat."
      />

      {hasError && (
        <section
          className="progress-error-banner"
          role="alert"
        >
          <Activity size={17} />

          <div>
            <strong>
              Data progres belum dapat dimuat.
            </strong>

            <p>{getProgressErrorMessage(error)}</p>
          </div>

          <button
            type="button"
            onClick={retryQueries}
          >
            <RefreshCw size={14} />
            Coba lagi
          </button>
        </section>
      )}

      <section
        className="progress-stats-grid"
        aria-label="Ringkasan progres"
      >
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.article
              key={stat.label}
              className="progress-stat-card"
              initial={{ opacity: 0, y: 11 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: index * 0.055,
                duration: 0.24,
              }}
            >
              <div
                className={`progress-stat-icon ${stat.tone}`}
              >
                <Icon size={19} />
              </div>

              <div className="progress-stat-copy">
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

      <section className="progress-main-grid">
        <article className="progress-panel progress-chart-panel">
          <div className="progress-panel-heading">
            <div>
              <span className="progress-eyebrow">
                PERFORMANCE
              </span>

              <h2>Skor pelafalan</h2>

              <p>
                Riwayat skor dari assessment yang sudah selesai.
              </p>
            </div>

            <div className="progress-panel-icon">
              <Activity size={18} />
            </div>
          </div>

          <div className="progress-chart-area">
            {historyQuery.isPending ? (
              <div className="progress-empty-state">
                Memuat riwayat skor…
              </div>
            ) : chartData.length > 0 ? (
              <ResponsiveContainer
                width="100%"
                height="100%"
              >
                <AreaChart
                  data={chartData}
                  margin={{
                    top: 10,
                    right: 10,
                    left: -20,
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
                        stopOpacity={0.25}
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
                    dataKey="date"
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fill: "#9294a6",
                      fontSize: 9,
                    }}
                    dy={9}
                  />

                  <YAxis domain={[0, 100]} hide />

                  <Tooltip
                    formatter={(value) => [
                      typeof value === "number"
                        ? `${value}/100`
                        : "—",
                      "Skor",
                    ]}
                    contentStyle={{
                      border: "1px solid #eceaf5",
                      borderRadius: 11,
                      fontSize: 10,
                    }}
                  />

                  <Area
                    type="monotone"
                    dataKey="score"
                    stroke="#8275f5"
                    strokeWidth={3}
                    fill="url(#kotoProgressGradient)"
                    activeDot={{
                      r: 5,
                      strokeWidth: 0,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="progress-empty-state progress-empty-rich">
                <div className="progress-empty-icon">
                  <Target size={22} />
                </div>

                <strong>
                  Belum ada hasil penilaian.
                </strong>

                <span>
                  Selesaikan latihan pertama untuk mulai
                  membangun riwayat skor.
                </span>

                <Link to="/latihan">
                  Mulai latihan
                  <ArrowRight size={14} />
                </Link>
              </div>
            )}
          </div>
        </article>

        <article className="progress-panel progress-consistency-panel">
          <div className="progress-panel-heading">
            <div>
              <span className="progress-eyebrow">
                CONSISTENCY
              </span>

              <h2>Keep showing up.</h2>

              <p>
                Ringkasan sesi latihan yang tersimpan.
              </p>
            </div>

            <div className="progress-panel-icon mint">
              <Clock3 size={18} />
            </div>
          </div>

          <div className="progress-completion-number">
            {completionRate === null
              ? "—"
              : `${completionRate}%`}
          </div>

          <div className="progress-completion-track">
            <span
              style={{
                width: `${completionRate ?? 0}%`,
              }}
            />
          </div>

          <div className="progress-completion-meta">
            <span>
              {summary?.completed_sessions ?? 0} selesai
            </span>

            <span>
              {summary?.total_sessions ?? 0} total sesi
            </span>
          </div>

          <div className="progress-consistency-note">
            <div>
              <CheckCircle2 size={15} />
              <span>Assessment selesai</span>

              <strong>
                {summary?.completed_assessments ?? "—"}
              </strong>
            </div>

            <div>
              <AudioLines size={15} />
              <span>Total assessment</span>

              <strong>
                {summary?.total_assessments ?? "—"}
              </strong>
            </div>
          </div>

          <Link
            to="/latihan"
            className="progress-start-link"
          >
            Lanjutkan latihan
            <ArrowRight size={14} />
          </Link>
        </article>
      </section>

      <section className="progress-history-panel">
        <div className="progress-panel-heading">
          <div>
            <span className="progress-eyebrow">
              RECENT ACTIVITY
            </span>

            <h2>Riwayat penilaian</h2>

            <p>
              Assessment selesai terbaru yang dikembalikan
              oleh Progress Service.
            </p>
          </div>

          <span className="progress-history-count">
            {history.length} hasil
          </span>
        </div>

        {historyQuery.isPending ? (
          <div className="progress-empty-state progress-history-empty">
            Memuat riwayat…
          </div>
        ) : history.length > 0 ? (
          <div className="progress-history-list">
            {history.map((item, index) => (
              <HistoryRow
                key={item.id}
                item={item}
                index={index}
              />
            ))}
          </div>
        ) : (
          <div className="progress-empty-state progress-history-empty">
            <div className="progress-empty-icon">
              <Trophy size={21} />
            </div>

            <strong>Belum ada riwayat.</strong>

            <span>
              Hasil assessment yang sudah selesai
              akan muncul di sini.
            </span>

            <Link to="/latihan">
              Coba latihan pertamamu
              <ArrowRight size={14} />
            </Link>
          </div>
        )}
      </section>

      <footer className="progress-footnote">
        <Clock3 size={13} />
        Hanya sesi dan assessment yang benar-benar
        tersimpan di backend yang dihitung dalam statistik ini.
      </footer>
    </motion.div>
  );
}
import {
  ArrowRight,
  ArrowUpRight,
  AudioLines,
  BookOpen,
  Clock3,
  Flame,
  Sparkles,
  Target,
} from "lucide-react";

import { motion } from "motion/react";
import { Link } from "react-router";

import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
} from "recharts";

import "./DashboardPage.css";

// Data contoh aktivitas belajar selama tujuh hari.
const weeklyData = [
  { day: "Sen", minutes: 12 },
  { day: "Sel", minutes: 18 },
  { day: "Rab", minutes: 10 },
  { day: "Kam", minutes: 25 },
  { day: "Jum", minutes: 16 },
  { day: "Sab", minutes: 32 },
  { day: "Min", minutes: 20 },
];

// Statistik awal untuk membentuk layout dashboard.
const stats = [
  {
    label: "Total latihan",
    value: "24",
    suffix: "sesi",
    icon: AudioLines,
    color: "#8275f5",
    background: "#f0efff",
  },
  {
    label: "Rata-rata skor",
    value: "82",
    suffix: "/100",
    icon: Target,
    color: "#e8875d",
    background: "#fff0e9",
  },
  {
    label: "Waktu belajar",
    value: "4.5",
    suffix: "jam",
    icon: Clock3,
    color: "#469d7c",
    background: "#e8f6ef",
  },
];

export default function DashboardPage() {
  return (
    <motion.div
      className="dashboard-page"
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: "easeOut" }}
    >
      <div className="page-heading">
        <div className="page-eyebrow">
          MONDAY MOTIVATION · KOTO SPACE
        </div>

        <h1 className="page-title">
          こんにちは, learner! ✨
        </h1>

        <p className="page-description">
          Setiap kata yang kamu ucapkan adalah satu langkah lebih dekat
          menuju bahasa Jepang yang lebih natural.
        </p>
      </div>

      <section className="hero-card">
        <div className="hero-copy">
          <div className="hero-kicker">
            <Sparkles size={14} />
            YOUR NEXT LITTLE ADVENTURE
          </div>

          <h2 className="hero-title">
            Belajar Jepang,
            <br />
            satu langkah setiap hari.
          </h2>

          <p className="hero-description">
            Asah pelafalanmu, pelajari kalimat baru, dan temukan
            progres kecil yang membuatmu semakin percaya diri.
          </p>

          <div className="hero-actions">
            <Link to="/latihan" className="btn-primary">
              Mulai latihan
              <ArrowRight size={16} />
            </Link>

            <Link to="/materi" className="btn-secondary">
              Jelajahi materi
              <BookOpen size={15} />
            </Link>
          </div>
        </div>

        <div className="hero-art" aria-hidden="true">
          <div className="hero-orbit" />

          <motion.div
            className="hero-kanji"
            animate={{
              y: [0, -8, 0],
              rotate: [-8, -4, -8],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            話
          </motion.div>
        </div>
      </section>

      <section className="stats-grid" aria-label="Ringkasan progres">
        {stats.map((stat, index) => {
          const Icon = stat.icon;

          return (
            <motion.div
              key={stat.label}
              className="stat-card"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: index * 0.08,
                duration: 0.3,
              }}
            >
              <div
                className="stat-icon"
                style={{
                  background: stat.background,
                  color: stat.color,
                }}
              >
                <Icon size={21} />
              </div>

              <div>
                <div className="stat-label">{stat.label}</div>

                <div className="stat-value">
                  {stat.value}
                  <span className="stat-suffix">
                    {stat.suffix}
                  </span>
                </div>
              </div>

              <ArrowUpRight
                size={17}
                color="#b4b3c4"
                className="stat-trend"
              />
            </motion.div>
          );
        })}
      </section>

      <section className="dashboard-grid">
        <div className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-title">
                Aktivitas belajar
              </div>

              <p className="panel-caption">
                Waktu belajar selama tujuh hari terakhir
              </p>
            </div>

            <div className="panel-period">
              MINGGU INI
            </div>
          </div>

          <div className="activity-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart
                data={weeklyData}
                margin={{
                  top: 8,
                  right: 7,
                  left: -23,
                  bottom: 0,
                }}
              >
                <defs>
                  <linearGradient
                    id="learningGradient"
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
                      stopOpacity={0.01}
                    />
                  </linearGradient>
                </defs>

                <CartesianGrid
                  strokeDasharray="4 5"
                  vertical={false}
                  stroke="#efedf5"
                />

                <XAxis
                  dataKey="day"
                  axisLine={false}
                  tickLine={false}
                  tick={{ fill: "#9294a6", fontSize: 10 }}
                  dy={10}
                />

                <Tooltip
                  contentStyle={{
                    border: "1px solid #eceaf5",
                    borderRadius: 12,
                    fontSize: 12,
                  }}
                  formatter={(value) => [
                    `${value} menit`,
                    "Belajar",
                  ]}
                />

                <Area
                  type="monotone"
                  dataKey="minutes"
                  stroke="#8275f5"
                  strokeWidth={3}
                  fill="url(#learningGradient)"
                  activeDot={{ r: 6, strokeWidth: 0 }}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>

          <div className="activity-note">
            <Flame size={14} color="#e88b48" />
            Konsistensi lebih penting daripada durasi.
          </div>
        </div>

        <div className="panel">
          <div className="panel-header">
            <div>
              <div className="panel-title">Today's focus</div>
              <p className="panel-caption">
                Satu kalimat untuk dipelajari hari ini.
              </p>
            </div>

            <Sparkles size={18} color="#8275f5" />
          </div>

          <div className="focus-card">
            <div className="focus-label">
              Japanese · Basic sentence
            </div>

            <div className="focus-japanese">
              今日はいい天気ですね。
            </div>

            <div className="focus-reading">
              きょうはいいてんきですね。
            </div>

            <div className="focus-meaning">
              "Hari ini cuacanya bagus, ya."
            </div>
          </div>

          <Link to="/materi" className="panel-link">
            Pelajari kalimat
            <ArrowRight size={14} />
          </Link>
        </div>
      </section>

      <div className="dashboard-disclaimer">
        <Clock3 size={13} />
        Statistik tampilan awal masih berupa data contoh, belum
        terhubung ke akun pengguna.
      </div>
    </motion.div>
  );
}
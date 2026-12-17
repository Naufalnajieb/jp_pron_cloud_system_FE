import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import {
  Activity,
  ArrowRight,
  BookOpen,
  CheckCircle2,
  Headphones,
  LoaderCircle,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  Send,
  Volume2,
  XCircle,
} from "lucide-react";

import SectionHero from "../../components/ui/SectionHero";
import {
  getExerciseByID,
  getExercises,
  getRandomExercise,
} from "../exercises/exerciseService";
import type { Exercise } from "../exercises/exercise.types";

import { PcmAudioRecorder, type RecordingResult } from "./audioRecorder";
import {
  completePracticeSession,
  createPracticeSession,
  getAssessment,
  getPracticeErrorMessage,
  uploadAssessment,
} from "./practiceService";
import type { PronunciationFeedback } from "./practice.types";

import "./PracticePage.css";

const MAX_RECORDING_SECONDS = 30;

const SCORE_DIMENSIONS = [
  { key: "accuracy", label: "Accuracy" },
  { key: "fluency", label: "Fluency" },
  { key: "prosodic", label: "Prosodic" },
  { key: "completeness", label: "Completeness" },
] as const;

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60).toString().padStart(2, "0");
  const remaining = Math.floor(seconds % 60).toString().padStart(2, "0");

  return `${minutes}:${remaining}`;
}

function formatTopic(topic?: string): string {
  if (!topic) return "Umum";

  return topic
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (character) => character.toUpperCase());
}

function getWordSignals(feedback?: PronunciationFeedback | null) {
  const engineResponse = feedback?.engine_response;
  const words = Array.isArray(engineResponse?.words)
    ? engineResponse.words
    : [];

  return words.flatMap((entry) => {
    if (!entry || typeof entry !== "object") return [];

    const word = entry as Record<string, unknown>;

    if (typeof word.word !== "string" || !word.word.trim()) {
      return [];
    }

    return [{
      token: word.word,
      probability: typeof word.prob === "number"
        ? word.prob
        : undefined,
    }];
  });
}

function getAudioWarnings(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.filter(
      (item): item is string => typeof item === "string",
    );
  }

  return typeof value === "string" && value.trim()
    ? [value]
    : [];
}

export default function PracticePage() {
  const queryClient = useQueryClient();

  const [level, setLevel] = useState("");
  const [exerciseID, setExerciseID] = useState("");

  const [sessionID, setSessionID] = useState<string | null>(null);
  const [assessmentID, setAssessmentID] = useState<string | null>(null);

  const [audio, setAudio] = useState<Blob | null>(null);
  const [audioStats, setAudioStats] = useState<RecordingResult | null>(null);
  const [audioURL, setAudioURL] = useState<string | null>(null);

  const [isRecording, setIsRecording] = useState(false);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const [micLevel, setMicLevel] = useState(0);

  const [message, setMessage] = useState<string | null>(null);
  const [sessionCloseError, setSessionCloseError] = useState(false);

  const recorderRef = useRef<PcmAudioRecorder | null>(null);
  const stoppingRef = useRef(false);
  const recordingStartedAtRef = useRef(0);
  const completedSessionRef = useRef<string | null>(null);

  // Memuat daftar materi untuk pilihan kalimat di sesi speaking.
  const exercisesQuery = useQuery({
    queryKey: ["learning", "practice-options", level],
    queryFn: ({ signal }) =>
      getExercises(
        {
          page: 1,
          pageSize: 50,
          level: level || undefined,
        },
        signal,
      ),
    staleTime: 60_000,
  });

  // Mengambil materi detail saat pengguna memilih kalimat tertentu.
  const detailQuery = useQuery({
    queryKey: ["learning", "exercise", exerciseID],
    queryFn: ({ signal }) => getExerciseByID(exerciseID, signal),
    enabled: Boolean(exerciseID),
    staleTime: 5 * 60_000,
  });

  // Menyediakan kalimat acak ketika pengguna belum memilih materi secara manual.
  const randomQuery = useQuery({
    queryKey: ["learning", "practice-random", level],
    queryFn: ({ signal }) =>
      getRandomExercise(signal, level || undefined),
    enabled: !exerciseID,
    staleTime: 0,
    retry: 1,
  });

  const exercise: Exercise | undefined = exerciseID
    ? detailQuery.data
    : randomQuery.data;

  // Polling hanya berjalan selama assessment masih berada di antrean atau diproses.
  const assessmentQuery = useQuery({
    queryKey: ["assessment", assessmentID],
    queryFn: ({ signal }) =>
      getAssessment(assessmentID as string, signal),
    enabled: Boolean(assessmentID),
    refetchInterval: (query) => {
      const status = query.state.data?.status;

      return status === "queued" || status === "processing"
        ? 1_500
        : false;
    },
    refetchOnWindowFocus: true,
  });

  // Membuat sesi terlebih dahulu sebelum mengunggah rekaman audio.
  const submitMutation = useMutation({
    mutationFn: async () => {
      if (!exercise || !audio) {
        throw new Error("Pilih kalimat dan rekam suara sebelum mengirim assessment.");
      }

      let activeSessionID = sessionID;

      if (!activeSessionID) {
        const session = await createPracticeSession(exercise.id);
        activeSessionID = session.id;
        setSessionID(session.id);
      }

      const audioFile = new File(
        [audio],
        `koto-recording-${Date.now()}.wav`,
        { type: "audio/wav" },
      );

      const assessment = await uploadAssessment(
        activeSessionID,
        exercise.id,
        audioFile,
      );

      return {
        sessionID: activeSessionID,
        assessment,
      };
    },
    onSuccess: ({ sessionID: newSessionID, assessment }) => {
      setSessionID(newSessionID);
      setAssessmentID(assessment.id);
      setMessage(null);
    },
  });

  // Menutup sesi dan menyegarkan data Dashboard serta Progress.
  const completeMutation = useMutation({
    mutationFn: completePracticeSession,
    onSuccess: async () => {
      setSessionCloseError(false);

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: ["progress", "summary"],
        }),
        queryClient.invalidateQueries({
          queryKey: ["progress", "history"],
        }),
      ]);
    },
    onError: () => setSessionCloseError(true),
  });

  // Menghentikan rekaman dan menyiapkan WAV untuk preview atau upload.
  const stopRecording = useCallback(async () => {
    const recorder = recorderRef.current;

    if (!recorder || stoppingRef.current) return;

    stoppingRef.current = true;

    try {
      const result = await recorder.stop();

      setAudio(result.blob);
      setAudioStats(result);
      setMessage(null);
    } catch (error) {
      setAudio(null);
      setAudioStats(null);

      setMessage(
        error instanceof Error
          ? error.message
          : "Rekaman tidak berhasil disiapkan.",
      );
    } finally {
      recorderRef.current = null;
      stoppingRef.current = false;
      setIsRecording(false);
      setMicLevel(0);
    }
  }, []);

  // Menghentikan rekaman otomatis agar ukuran file dan durasinya terkontrol.
  useEffect(() => {
    if (!isRecording) return undefined;

    const timer = window.setInterval(() => {
      const elapsed = Math.floor(
        (Date.now() - recordingStartedAtRef.current) / 1_000,
      );

      setRecordingSeconds(Math.min(elapsed, MAX_RECORDING_SECONDS));

      if (elapsed >= MAX_RECORDING_SECONDS) {
        void stopRecording();
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [isRecording, stopRecording]);

  // Mengelola URL sementara untuk pemutaran ulang rekaman.
  useEffect(() => {
    if (!audio) {
      setAudioURL(null);
      return undefined;
    }

    const objectURL = URL.createObjectURL(audio);
    setAudioURL(objectURL);

    return () => URL.revokeObjectURL(objectURL);
  }, [audio]);

  // Menutup sesi hanya sekali setelah hasil assessment selesai.
  useEffect(() => {
    if (
      assessmentQuery.data?.status !== "completed" ||
      !sessionID ||
      completedSessionRef.current === sessionID
    ) {
      return;
    }

    completedSessionRef.current = sessionID;
    completeMutation.mutate(sessionID);
  }, [
    assessmentQuery.data?.status,
    sessionID,
    completeMutation.mutate,
  ]);

  // Memastikan mikrofon dan audio TTS dilepas ketika halaman ditutup.
  useEffect(() => {
    return () => {
      void recorderRef.current?.cancel();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const assessment = assessmentQuery.data;

  const isProcessing = Boolean(
    assessmentID &&
      (
        assessmentQuery.isPending ||
        assessment?.status === "queued" ||
        assessment?.status === "processing"
      ),
  );

  const score = typeof assessment?.pronunciation_score === "number"
    ? Math.max(0, Math.min(100, assessment.pronunciation_score))
    : null;

  const scores = assessment?.feedback?.scores;

  const wordSignals = useMemo(
    () => getWordSignals(assessment?.feedback),
    [assessment?.feedback],
  );

  const audioWarnings = useMemo(
    () => getAudioWarnings(assessment?.feedback?.audio_warnings),
    [assessment?.feedback?.audio_warnings],
  );

  const isExercisePending = exerciseID
    ? detailQuery.isPending
    : randomQuery.isPending;

  const exerciseError = exerciseID
    ? detailQuery.error
    : randomQuery.error;

  // Membersihkan state satu percobaan tanpa menghapus data historis backend.
  async function clearAttempt() {
    if (recorderRef.current) {
      await recorderRef.current.cancel();
      recorderRef.current = null;
    }

    setIsRecording(false);
    setRecordingSeconds(0);
    setMicLevel(0);

    setAudio(null);
    setAudioStats(null);

    setSessionID(null);
    setAssessmentID(null);

    setMessage(null);
    setSessionCloseError(false);

    completedSessionRef.current = null;

    submitMutation.reset();
    completeMutation.reset();

    if (assessmentID) {
      queryClient.removeQueries({
        queryKey: ["assessment", assessmentID],
      });
    }
  }

  // Meminta izin mikrofon lalu memulai capture PCM.
  async function startRecording() {
    if (!exercise || isProcessing || submitMutation.isPending) return;

    setMessage(null);
    setAudio(null);
    setAudioStats(null);
    setRecordingSeconds(0);

    const recorder = new PcmAudioRecorder(setMicLevel);
    recorderRef.current = recorder;

    try {
      await recorder.start();

      recordingStartedAtRef.current = Date.now();
      setIsRecording(true);
    } catch (error) {
      recorderRef.current = null;

      setMessage(
        error instanceof Error
          ? error.message
          : "Mikrofon tidak dapat diakses.",
      );

      await recorder.cancel();
    }
  }

  async function changeExercise(nextID: string) {
    await clearAttempt();
    setExerciseID(nextID);
  }

  async function changeLevel(nextLevel: string) {
    await clearAttempt();

    setLevel(nextLevel);
    setExerciseID("");
  }

  async function chooseRandomExercise() {
    await clearAttempt();
    setExerciseID("");

    await randomQuery.refetch();
  }

  // Menggunakan Japanese voice yang tersedia pada perangkat sebagai panduan sementara.
  function playDeviceVoice() {
    if (!exercise) return;

    if (!("speechSynthesis" in window)) {
      setMessage("Browser belum menyediakan fitur pembacaan teks Jepang.");
      return;
    }

    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(exercise.sentence_ja);
    utterance.lang = "ja-JP";
    utterance.rate = 0.82;

    const japaneseVoice = window.speechSynthesis
      .getVoices()
      .find((voice) => voice.lang.toLowerCase().startsWith("ja"));

    if (japaneseVoice) {
      utterance.voice = japaneseVoice;
    }

    window.speechSynthesis.speak(utterance);

    setMessage(
      japaneseVoice
        ? `Panduan menggunakan suara ${japaneseVoice.name} dari perangkat.`
        : "Browser meminta suara ja-JP. Pastikan Japanese voice tersedia di perangkat.",
    );
  }

  return (
    <motion.div
      className="content-area practice-page"
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
    >
      <SectionHero
        eyebrow="PRONUNCIATION STUDIO"
        title={
          <>
            Latih pelafalanmu,
            <br />
            satu kalimat setiap waktu.
          </>
        }
        description="Dengarkan kalimat, ucapkan dengan jelas, lalu tinjau hasil penilaian suaramu."
        visual={
          <motion.div
            className="section-hero-symbol"
            animate={{ y: [0, -7, 0], rotate: [-5, -2, -5] }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            声
          </motion.div>
        }
      />

      <section className="practice-workspace">
        <div className="practice-workspace-heading">
          <h2>Speaking session</h2>

          <button
            className="practice-random-button"
            type="button"
            onClick={() => void chooseRandomExercise()}
            disabled={
              isRecording ||
              submitMutation.isPending ||
              isProcessing
            }
          >
            <RefreshCw size={15} />
            Kalimat acak
          </button>
        </div>

        <div className="practice-filters">
          <label>
            <span>LEVEL JLPT</span>

            <select
              value={level}
              onChange={(event) => void changeLevel(event.target.value)}
              disabled={
                isRecording ||
                submitMutation.isPending ||
                isProcessing
              }
            >
              <option value="">Semua level</option>

              {["N5", "N4", "N3", "N2", "N1"].map((item) => (
                <option key={item} value={item}>
                  {item}
                </option>
              ))}
            </select>
          </label>

          <label>
            <span>PILIH KALIMAT</span>

            <select
              value={exerciseID || exercise?.id || ""}
              onChange={(event) => void changeExercise(event.target.value)}
              disabled={
                exercisesQuery.isPending ||
                isRecording ||
                submitMutation.isPending ||
                isProcessing
              }
            >
              {exercise && !exercisesQuery.data?.data.some(
                (item) => item.id === exercise.id,
              ) && (
                <option value={exercise.id}>
                  {exercise.sentence_ja}
                </option>
              )}

              {(exercisesQuery.data?.data ?? []).map((item) => (
                <option key={item.id} value={item.id}>
                  {item.jlpt_level} · {item.sentence_ja}
                </option>
              ))}
            </select>
          </label>
        </div>

        {isExercisePending ? (
          <div className="practice-state">
            <LoaderCircle className="practice-spinner" size={22} />
            Mengambil kalimat dari Learning Service…
          </div>
        ) : exerciseError || !exercise ? (
          <div className="practice-state" role="alert">
            <BookOpen size={25} />
            <strong>Kalimat latihan belum tersedia.</strong>
            <p>
              {exerciseError instanceof Error
                ? exerciseError.message
                : "Pastikan Learning Service aktif dan memiliki materi yang sudah ditinjau."}
            </p>
            <button
              type="button"
              onClick={() =>
                void (exerciseID
                  ? detailQuery.refetch()
                  : randomQuery.refetch())
              }
            >
              <RefreshCw size={14} />
              Coba lagi
            </button>
          </div>
        ) : (
          <article className="practice-session-card">
            <div className="practice-card-topline">
              <div className="practice-card-tags">
                <span className="practice-level-tag">
                  {exercise.jlpt_level || "Japanese"}
                </span>
                <span className="practice-topic-tag">
                  {formatTopic(exercise.topic)}
                </span>
              </div>

              <span className="practice-step-label">
                READ · SPEAK · REVIEW
              </span>
            </div>

            <div className="practice-sentence-row">
              <div className="practice-sentence-copy">
                <p className="practice-sentence-label">
                  UCAPKAN KALIMAT INI
                </p>

                <h3 lang="ja" className="practice-japanese-sentence">
                  {exercise.sentence_ja}
                </h3>

                <p lang="ja" className="practice-kana-reading">
                  {exercise.reading_kana || "Bacaan kana belum tersedia"}
                </p>

                {exercise.romaji && (
                  <p className="practice-romaji-reading">
                    {exercise.romaji}
                  </p>
                )}

                {exercise.translation && (
                  <p className="practice-translation">
                    {exercise.translation}
                  </p>
                )}
              </div>

              <div className="practice-mic-area">
                <button
                  className={`practice-mic-button ${
                    isRecording ? "is-recording" : ""
                  }`}
                  type="button"
                  onClick={() =>
                    isRecording
                      ? void stopRecording()
                      : void startRecording()
                  }
                  disabled={
                    submitMutation.isPending ||
                    isProcessing ||
                    assessment?.status === "completed"
                  }
                  aria-label={
                    isRecording ? "Hentikan rekaman" : "Mulai rekam"
                  }
                >
                  {isRecording
                    ? <MicOff size={23} />
                    : <Mic size={24} />}
                </button>

                <span className="practice-mic-label">
                  {isRecording
                    ? "Berbicara sekarang"
                    : audio
                      ? "Rekam ulang"
                      : "Mulai bicara"}
                </span>

                <span className="practice-recording-timer">
                  {formatDuration(recordingSeconds)} / 00:30
                </span>
              </div>
            </div>

            <div className="practice-card-actions">
              <button
                className="practice-reference-button"
                type="button"
                onClick={playDeviceVoice}
                disabled={
                  isRecording ||
                  submitMutation.isPending ||
                  isProcessing
                }
              >
                <Volume2 size={15} />
                Dengarkan suara perangkat
              </button>

              <span className="practice-recording-state">
                <span
                  className={`practice-state-dot ${
                    isRecording
                      ? "is-live"
                      : audio
                        ? "is-ready"
                        : ""
                  }`}
                />
                {isRecording
                  ? "Mikrofon aktif"
                  : audio
                    ? "Rekaman siap ditinjau"
                    : "Menunggu rekaman"}
              </span>
            </div>

            {message && (
              <p className="practice-reference-note">
                <Headphones size={13} />
                {message}
              </p>
            )}

            {isRecording && (
              <div
                className="practice-live-meter"
                aria-label="Level suara mikrofon"
              >
                <span
                  style={{
                    width: `${Math.min(100, Math.round(micLevel * 500))}%`,
                  }}
                />
              </div>
            )}

            {audio && audioURL && (
              <div className="practice-preview-panel">
                <div className="practice-preview-heading">
                  <div>
                    <strong>Periksa rekamanmu</strong>
                    <span>
                      WAV · PCM 16-bit · 16 kHz · Mono
                    </span>
                  </div>

                  <span>{(audio.size / 1024).toFixed(0)} KB</span>
                </div>

                <audio controls src={audioURL} preload="metadata">
                  Browser tidak mendukung pemutar audio.
                </audio>

                {audioStats && (
                  audioStats.peakLevel > 0.98 ||
                  audioStats.rmsLevel < 0.002
                ) && (
                  <p className="practice-audio-warning">
                    {audioStats.peakLevel > 0.98
                      ? "Sinyal mendekati clipping. Coba sedikit menjauh dari mikrofon."
                      : "Sinyal cukup pelan. Dekatkan diri ke mikrofon dan gunakan suara normal."}
                  </p>
                )}
              </div>
            )}

            {submitMutation.isError && (
              <div className="practice-inline-error" role="alert">
                <XCircle size={15} />
                {getPracticeErrorMessage(submitMutation.error)}
              </div>
            )}

            {assessmentID && assessmentQuery.isError && (
              <div className="practice-inline-error" role="alert">
                <XCircle size={15} />
                {getPracticeErrorMessage(assessmentQuery.error)}
                <button
                  type="button"
                  onClick={() => void assessmentQuery.refetch()}
                >
                  Coba lagi
                </button>
              </div>
            )}

            <div className="practice-submit-row">
              <p>
                Gunakan ruangan tenang dan headset bila tersedia agar
                suara speaker tidak masuk kembali ke mikrofon.
              </p>

              <button
                className="practice-submit-button"
                type="button"
                onClick={() => submitMutation.mutate()}
                disabled={
                  !audio ||
                  submitMutation.isPending ||
                  isProcessing ||
                  assessment?.status === "completed"
                }
              >
                {submitMutation.isPending || isProcessing ? (
                  <>
                    <LoaderCircle className="practice-spinner" size={15} />
                    Menganalisis…
                  </>
                ) : (
                  <>
                    <Send size={14} />
                    Analisis pelafalan
                  </>
                )}
              </button>
            </div>
          </article>
        )}

        {isProcessing && (
          <div className="practice-processing-card">
            <LoaderCircle className="practice-spinner" size={22} />
            <div>
              <strong>
                {assessment?.status === "processing"
                  ? "Audio sedang dianalisis"
                  : "Rekaman masuk antrean"}
              </strong>
              <p>
                Speech Worker sedang memproses rekaman melalui
                Pronunciada. Hasil akan tampil di halaman ini.
              </p>
            </div>
          </div>
        )}

        {assessment?.status === "completed" && (
          <motion.section
            className="assessment-result-card"
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28 }}
          >
            <div className="assessment-result-heading">
              <span className="assessment-result-icon">
                <CheckCircle2 size={21} />
              </span>

              <div>
                <span className="assessment-result-eyebrow">
                  ASSESSMENT COMPLETE
                </span>
                <h2>Hasil penilaian pelafalan</h2>
              </div>
            </div>

            <div className="assessment-score-overview">
              <div
                className="assessment-score-ring"
                style={{
                  background: `conic-gradient(
                    #8275f5 ${(score ?? 0) * 3.6}deg,
                    var(--koto-border) 0deg
                  )`,
                }}
              >
                <div>
                  <strong>
                    {score === null ? "—" : Math.round(score)}
                  </strong>
                  <span>/100</span>
                </div>
              </div>

              <div className="assessment-score-copy">
                <span className="assessment-completed-badge">
                  Penilaian selesai
                </span>
                <h3>Skor keseluruhan</h3>
                <p>
                  {assessment.feedback?.score_interpretation ||
                    "Skor merupakan estimasi penerimaan pelafalan oleh engine, bukan persentase fonem yang pasti benar."}
                </p>
              </div>
            </div>

            {assessment.recognized_text?.trim() && (
              <div className="assessment-transcription">
                <h3>Teks yang dikenali</h3>
                <p lang="ja">{assessment.recognized_text}</p>
              </div>
            )}

            {scores && SCORE_DIMENSIONS.some(
              (item) => typeof scores[item.key] === "number",
            ) && (
              <div className="assessment-dimensions">
                <h3>Dimensi yang tersedia</h3>

                <div className="assessment-dimension-grid">
                  {SCORE_DIMENSIONS.map((item) => {
                    const value = scores[item.key];

                    if (typeof value !== "number") return null;

                    const safeValue = Math.max(0, Math.min(100, value));

                    return (
                      <div className="assessment-dimension" key={item.key}>
                        <div className="assessment-dimension-heading">
                          <strong>{item.label}</strong>
                          <span>{Math.round(safeValue)}/100</span>
                        </div>

                        <div className="assessment-dimension-track">
                          <span style={{ width: `${safeValue}%` }} />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {wordSignals.length > 0 && (
              <div className="assessment-word-signals">
                <h3>Detail kata dari engine</h3>
                <p>
                  Sinyal ini berasal dari respons internal Pronunciada;
                  belum menjadi penetapan benar atau salah per kata.
                </p>

                <div className="assessment-word-list">
                  {wordSignals.map((item, index) => (
                    <div
                      className="assessment-word-item"
                      key={`${item.token}-${index}`}
                    >
                      <strong lang="ja">{item.token}</strong>

                      {typeof item.probability === "number" && (
                        <span>
                          Indikator model {item.probability.toFixed(2)}
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {audioWarnings.length > 0 && (
              <div className="assessment-audio-warnings">
                <strong>Catatan kualitas audio</strong>
                {audioWarnings.map((warning, index) => (
                  <p key={`${warning}-${index}`}>{warning}</p>
                ))}
              </div>
            )}

            {assessment.feedback?.limitations?.map((item) => (
              <p className="assessment-limitation-note" key={item}>
                {item}
              </p>
            ))}

            <div className="assessment-honesty-note">
              <Activity size={16} />
              <p>
                Hasil ditampilkan sesuai data engine yang tersedia.
                Penandaan <span lang="ja">正解</span> /{" "}
                <span lang="ja">間違い</span> dan koreksi fonem
                membutuhkan pipeline ASR/alignment yang tervalidasi.
              </p>
            </div>

            {sessionCloseError && (
              <div className="practice-inline-error" role="alert">
                Sesi sudah dinilai, tetapi belum berhasil ditutup.
                <button
                  type="button"
                  onClick={() =>
                    sessionID && completeMutation.mutate(sessionID)
                  }
                >
                  Sinkronkan sesi
                </button>
              </div>
            )}

            <div className="assessment-result-actions">
              <button
                className="practice-submit-button"
                type="button"
                onClick={() => void clearAttempt()}
              >
                <RotateCcw size={14} />
                Coba kalimat ini lagi
              </button>

              <button
                className="practice-secondary-button"
                type="button"
                onClick={() => void chooseRandomExercise()}
              >
                Kalimat berikutnya
                <ArrowRight size={14} />
              </button>
            </div>
          </motion.section>
        )}

        {assessment?.status === "failed" && (
          <div className="practice-failed-card" role="alert">
            <XCircle size={20} />

            <div>
              <strong>Penilaian belum berhasil.</strong>
              <p>
                Rekaman tidak dapat diproses worker. Periksa kualitas
                rekaman, lalu coba lagi.
              </p>
            </div>

            <button
              type="button"
              onClick={() => void clearAttempt()}
            >
              <RotateCcw size={14} />
              Rekam ulang
            </button>
          </div>
        )}
      </section>
    </motion.div>
  );
}
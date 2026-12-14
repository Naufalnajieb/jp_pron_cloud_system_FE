import { useCallback, useEffect, useRef, useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { motion } from "motion/react";
import { useSearchParams } from "react-router";

import {
  AlertCircle,
  ArrowRight,
  AudioLines,
  CheckCircle2,
  ChevronDown,
  CircleHelp,
  Headphones,
  LoaderCircle,
  Mic,
  MicOff,
  RefreshCw,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Square,
  Target,
  Waves,
} from "lucide-react";

import ModuleIntro from "../../components/ui/ModuleIntro";

import {
  completePracticeSession,
  createPracticeSession,
  getAssessment,
  getPracticeErrorMessage,
  getPracticeExercise,
  getPracticeExercises,
  uploadAssessment,
} from "./practiceService";

import type {
  PracticeSession,
  PronunciationFeedback,
  SpeechAssessment,
} from "./practice.types";

import type { Exercise } from "../exercises/exercise.types";

import "./PracticePage.css";

const MAX_RECORDING_SECONDS = 60;
const MAX_AUDIO_BYTES = 10 * 1024 * 1024;
const OUTPUT_SAMPLE_RATE = 48_000;

const RECORDER_MIME_TYPES = [
  "audio/webm;codecs=opus",
  "audio/webm",
  "audio/ogg;codecs=opus",
  "audio/ogg",
  "audio/mp4",
];

function formatDuration(seconds: number): string {
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
}

function formatTopic(value?: string): string {
  if (!value) return "General";

  return value
    .split(/[-_\s]+/)
    .filter(Boolean)
    .map((part) =>
      part.charAt(0).toUpperCase() + part.slice(1),
    )
    .join(" ");
}

function writeASCII(
  view: DataView,
  offset: number,
  value: string,
): void {
  for (let index = 0; index < value.length; index += 1) {
    view.setUint8(
      offset + index,
      value.charCodeAt(index),
    );
  }
}

/**
 * Membuat file PCM WAV mono 16-bit.
 *
 * Format ini digunakan sebagai output standar sebelum
 * rekaman dikirim ke backend.
 */
function encodeMonoWav(
  samples: Float32Array,
  sampleRate: number,
): Blob {
  const bytesPerSample = 2;
  const dataSize = samples.length * bytesPerSample;

  const buffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(buffer);

  writeASCII(view, 0, "RIFF");
  view.setUint32(4, 36 + dataSize, true);

  writeASCII(view, 8, "WAVE");
  writeASCII(view, 12, "fmt ");

  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);

  view.setUint32(24, sampleRate, true);
  view.setUint32(
    28,
    sampleRate * bytesPerSample,
    true,
  );

  view.setUint16(32, bytesPerSample, true);
  view.setUint16(34, 16, true);

  writeASCII(view, 36, "data");
  view.setUint32(40, dataSize, true);

  let peak = 0;

  for (let index = 0; index < samples.length; index += 1) {
    peak = Math.max(
      peak,
      Math.abs(samples[index]),
    );
  }

  // Normalisasi peak dibatasi maksimal 3x
  // agar noise ruangan tidak ikut diperkuat berlebihan.
  const gain = peak > 0.0001
    ? Math.min(0.92 / peak, 3)
    : 1;

  for (let index = 0; index < samples.length; index += 1) {
    const normalized = Math.max(
      -1,
      Math.min(1, samples[index] * gain),
    );

    const pcm = normalized < 0
      ? normalized * 0x8000
      : normalized * 0x7fff;

    view.setInt16(
      44 + index * bytesPerSample,
      pcm,
      true,
    );
  }

  return new Blob(
    [buffer],
    { type: "audio/wav" },
  );
}

/**
 * Mengonversi hasil MediaRecorder menjadi PCM WAV.
 *
 * WebM/Opus dan OGG/Opus tidak diteruskan langsung
 * ke Pronunciada.
 */
async function normalizeRecordingToWav(
  recording: Blob,
): Promise<Blob> {
  if (!recording.size) {
    throw new Error(
      "Rekaman kosong. Silakan rekam ulang.",
    );
  }

  const AudioContextConstructor = window.AudioContext;
  const OfflineAudioContextConstructor =
    window.OfflineAudioContext;

  if (
    !AudioContextConstructor ||
    !OfflineAudioContextConstructor
  ) {
    throw new Error(
      "Browser tidak mendukung konversi audio. Gunakan Chrome atau Edge terbaru.",
    );
  }

  const decoder = new AudioContextConstructor();

  try {
    const decoded = await decoder.decodeAudioData(
      await recording.arrayBuffer(),
    );

    if (
      !Number.isFinite(decoded.duration) ||
      decoded.duration <= 0
    ) {
      throw new Error("Durasi audio tidak valid.");
    }

    const frameCount = Math.ceil(
      decoded.duration * OUTPUT_SAMPLE_RATE,
    );

    const offline = new OfflineAudioContextConstructor(
      1,
      frameCount,
      OUTPUT_SAMPLE_RATE,
    );

    const source = offline.createBufferSource();

    source.buffer = decoded;
    source.connect(offline.destination);
    source.start(0);

    // Downmix ke satu channel dan resample secara konsisten.
    const rendered = await offline.startRendering();

    const monoSamples = rendered.getChannelData(0);

    const wav = encodeMonoWav(
      monoSamples,
      OUTPUT_SAMPLE_RATE,
    );

    if (wav.size > MAX_AUDIO_BYTES) {
      throw new Error(
        "Ukuran rekaman setelah konversi melebihi batas 10 MB.",
      );
    }

    return wav;
  } catch (error) {
    if (
      error instanceof Error &&
      error.message.includes("Ukuran rekaman")
    ) {
      throw error;
    }

    throw new Error(
      "Browser gagal membaca rekaman. Coba rekam ulang menggunakan Chrome atau Edge.",
    );
  } finally {
    if (decoder.state !== "closed") {
      await decoder.close();
    }
  }
}

function clampScore(value: number): number {
  return Math.max(0, Math.min(100, value));
}

function getAssessmentStatusLabel(
  status?: SpeechAssessment["status"],
): string {
  switch (status) {
    case "queued":
      return "Menunggu antrean";

    case "processing":
      return "Sedang dianalisis";

    case "completed":
      return "Penilaian selesai";

    case "failed":
      return "Penilaian gagal";

    default:
      return "Belum dikirim";
  }
}

function asStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.map((item) =>
      typeof item === "string"
        ? item
        : JSON.stringify(item),
    );
  }

  if (typeof value === "string" && value.trim()) {
    return [value];
  }

  return [];
}

function getWordFeedback(
  feedback?: PronunciationFeedback | null,
): Array<Record<string, unknown>> {
  const words = feedback?.engine_response?.words;

  if (!Array.isArray(words)) return [];

  return words.filter(
    (word): word is Record<string, unknown> =>
      typeof word === "object" &&
      word !== null,
  );
}

function getNestedNumber(
  record: Record<string, unknown>,
  keys: string[],
): number | null {
  for (const key of keys) {
    const value = record[key];

    if (
      typeof value === "number" &&
      Number.isFinite(value)
    ) {
      return value;
    }
  }

  return null;
}

function ScoreRing({
  score,
}: {
  score: number;
}) {
  const safeScore = clampScore(score);

  return (
    <div
      className="practice-score-ring"
      style={{
        background: `conic-gradient(#8275f5 ${safeScore * 3.6}deg, #efedf7 0deg)`,
      }}
      role="img"
      aria-label={`Skor pelafalan ${Math.round(safeScore)} dari 100`}
    >
      <div>
        <strong>{Math.round(safeScore)}</strong>
        <span>/100</span>
      </div>
    </div>
  );
}

function AssessmentResult({
  assessment,
}: {
  assessment: SpeechAssessment;
}) {
  if (assessment.status === "failed") {
    return (
      <div
        className="practice-result-error"
        role="alert"
      >
        <AlertCircle size={22} />

        <div>
          <strong>Penilaian belum berhasil.</strong>

          <p>
            Worker tidak dapat menyelesaikan rekaman ini.
            Periksa kualitas suara dan coba kembali.
          </p>
        </div>
      </div>
    );
  }

  const feedback = assessment.feedback;

  const score =
    assessment.pronunciation_score ??
    feedback?.scores?.total;

  if (
    typeof score !== "number" ||
    !Number.isFinite(score)
  ) {
    return (
      <div className="practice-result-error">
        <AlertCircle size={20} />

        <div>
          <strong>Skor belum tersedia.</strong>

          <p>
            Assessment selesai, tetapi engine tidak
            mengembalikan skor keseluruhan.
          </p>
        </div>
      </div>
    );
  }

  const words = getWordFeedback(feedback);
  const warnings = asStringList(feedback?.audio_warnings);
  const limitations = feedback?.limitations ?? [];

  const dimensions = [
    {
      label: "Accuracy",
      value: feedback?.scores?.accuracy,
      note: "Ketepatan bunyi yang dinilai engine.",
    },
    {
      label: "Fluency",
      value: feedback?.scores?.fluency,
      note: "Kelancaran pengucapan.",
    },
    {
      label: "Prosodic",
      value: feedback?.scores?.prosodic,
      note: "Ritme dan prosodi yang tersedia.",
    },
    {
      label: "Completeness",
      value: feedback?.scores?.completeness,
      note: "Kelengkapan ujaran.",
    },
  ];

  return (
    <section className="practice-result-card">
      <div className="practice-result-heading">
        <div>
          <span className="practice-section-kicker">
            <CheckCircle2 size={14} />
            ASSESSMENT COMPLETED
          </span>

          <h3>Good effort. Keep practicing.</h3>

          <p>
            Berikut hasil yang dikembalikan oleh Pronunciada.
          </p>
        </div>

        <span className="practice-result-label">
          <Sparkles size={14} />
          Result
        </span>
      </div>

      <div className="practice-result-overview">
        <ScoreRing score={score} />

        <div>
          <span className="practice-result-overline">
            OVERALL PRONUNCIATION SCORE
          </span>

          <h4>
            {score >= 80
              ? "Strong attempt!"
              : score >= 60
                ? "A good start!"
                : "One step at a time."}
          </h4>

          <p>
            {feedback?.score_interpretation ||
              "Skor adalah estimasi engine, bukan persentase fonem yang benar."}
          </p>
        </div>
      </div>

      <div className="practice-dimension-grid">
        {dimensions.map((item) => {
          const available =
            typeof item.value === "number" &&
            Number.isFinite(item.value);

          const value = available
            ? clampScore(item.value as number)
            : 0;

          return (
            <div
              className="practice-dimension"
              key={item.label}
            >
              <div>
                <span>{item.label}</span>

                <strong>
                  {available
                    ? `${Math.round(value)}/100`
                    : "—"}
                </strong>
              </div>

              <div className="practice-dimension-track">
                <span style={{ width: `${value}%` }} />
              </div>

              <p>
                {available
                  ? item.note
                  : "Dimensi ini tidak diberikan engine."}
              </p>
            </div>
          );
        })}
      </div>

      {warnings.length > 0 && (
        <div className="practice-feedback-note warning">
          <AlertCircle size={16} />

          <div>
            <strong>Catatan rekaman</strong>

            {warnings.map((warning, index) => (
              <p key={index}>{warning}</p>
            ))}
          </div>
        </div>
      )}

      {words.length > 0 && (
        <div className="practice-word-feedback">
          <div className="practice-subheading">
            <AudioLines size={16} />
            Feedback per kata
          </div>

          <p>
            Detail ini merupakan keluaran engine asli.
            Skor `prob` per kata memakai skala 0–1.
          </p>

          <div className="practice-word-list">
            {words.slice(0, 16).map((word, index) => {
              const label =
                word.word ??
                word.text ??
                word.token;

              const rawScore = getNestedNumber(
                word,
                ["prob", "score", "accuracy"],
              );

              const wordScore =
                rawScore === null
                  ? null
                  : clampScore(
                      rawScore <= 1
                        ? rawScore * 100
                        : rawScore,
                    );

              return (
                <div
                  className="practice-word-chip"
                  key={`${String(label ?? "word")}-${index}`}
                >
                  <span>
                    {typeof label === "string"
                      ? label
                      : `Kata ${index + 1}`}
                  </span>

                  <strong>
                    {wordScore === null
                      ? "—"
                      : `${Math.round(wordScore)}%`}
                  </strong>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {limitations.length > 0 && (
        <div className="practice-feedback-note">
          <CircleHelp size={16} />

          <div>
            <strong>Batasan penilaian</strong>

            {limitations.map((item, index) => (
              <p key={index}>{item}</p>
            ))}
          </div>
        </div>
      )}

      <p className="practice-result-disclaimer">
        Skor merupakan estimasi model. Integrasi ini tidak
        memberikan skor pitch accent leksikal secara terpisah
        dan bukan sertifikasi JLPT.
      </p>
    </section>
  );
}

export default function PracticePage() {
  const [searchParams, setSearchParams] = useSearchParams();

  const queryExerciseID =
    searchParams.get("exerciseId") ?? "";

  const [selectedExerciseID, setSelectedExerciseID] =
    useState(queryExerciseID);

  const [session, setSession] =
    useState<PracticeSession | null>(null);

  const [audioBlob, setAudioBlob] =
    useState<Blob | null>(null);

  const [audioPreviewURL, setAudioPreviewURL] =
    useState("");

  const [isRecording, setIsRecording] =
    useState(false);

  const [isPreparingAudio, setIsPreparingAudio] =
    useState(false);

  const [isUploading, setIsUploading] =
    useState(false);

  const [elapsedSeconds, setElapsedSeconds] =
    useState(0);

  const [assessmentID, setAssessmentID] =
    useState<string | null>(null);

  const [errorMessage, setErrorMessage] =
    useState("");

  const [microphones, setMicrophones] = useState<
    Array<{ deviceId: string; label: string }>
  >([]);

  const [selectedMicrophoneID, setSelectedMicrophoneID] =
    useState("");

  const [enhanceCapture, setEnhanceCapture] =
    useState(true);

  const [microphoneStatus, setMicrophoneStatus] =
    useState("");

  const recorderRef = useRef<MediaRecorder | null>(null);

  const streamRef = useRef<MediaStream | null>(null);

  const chunksRef = useRef<Blob[]>([]);

  const completedSessionRef = useRef<string | null>(null);

  const queryClient = useQueryClient();

  // Mengambil pilihan materi.
  const exerciseListQuery = useQuery({
    queryKey: ["practice", "exercise-options"],
    queryFn: getPracticeExercises,
    staleTime: 60_000,
  });

  const exercises = exerciseListQuery.data ?? [];

  // Sinkronisasi exerciseId dari halaman Materi.
  useEffect(() => {
    if (
      queryExerciseID &&
      queryExerciseID !== selectedExerciseID
    ) {
      setSelectedExerciseID(queryExerciseID);
      setSession(null);
      setAudioBlob(null);
      setAssessmentID(null);
      setElapsedSeconds(0);
      setErrorMessage("");
      completedSessionRef.current = null;
    }
  }, [queryExerciseID, selectedExerciseID]);

  // Memilih materi pertama apabila belum ada pilihan.
  useEffect(() => {
    if (!selectedExerciseID && exercises.length > 0) {
      const firstID = exercises[0].id;

      setSelectedExerciseID(firstID);

      setSearchParams(
        { exerciseId: firstID },
        { replace: true },
      );
    }
  }, [
    selectedExerciseID,
    exercises,
    setSearchParams,
  ]);

  // Mengambil detail kalimat.
  const exerciseQuery = useQuery({
    queryKey: [
      "practice",
      "exercise-detail",
      selectedExerciseID,
    ],
    queryFn: () => getPracticeExercise(selectedExerciseID),
    enabled: Boolean(selectedExerciseID),
    staleTime: 60_000,
  });

  const selectedExercise: Exercise | undefined =
    exerciseQuery.data ??
    exercises.find(
      (exercise) => exercise.id === selectedExerciseID,
    );

  // Polling status assessment.
  const assessmentQuery = useQuery({
    queryKey: ["assessment", assessmentID],

    queryFn: () => getAssessment(assessmentID as string),

    enabled: Boolean(assessmentID),

    refetchInterval: (query) => {
      const status = query.state.data?.status;

      return (
        status === "completed" ||
        status === "failed"
      )
        ? false
        : 2_000;
    },

    refetchIntervalInBackground: false,
    retry: 2,
  });

  const assessment = assessmentQuery.data;

  const isAssessmentActive =
    assessment?.status === "queued" ||
    assessment?.status === "processing";

  const isAssessmentFinal =
    assessment?.status === "completed" ||
    assessment?.status === "failed";

  const hasLockedSession = Boolean(
    session || assessmentID,
  );

  // Mendapatkan daftar microphone yang tersedia.
  const refreshMicrophones = useCallback(async () => {
    if (!navigator.mediaDevices?.enumerateDevices) return;

    try {
      const devices =
        await navigator.mediaDevices.enumerateDevices();

      const inputs = devices
        .filter((device) => device.kind === "audioinput")
        .map((device, index) => ({
          deviceId: device.deviceId,
          label: device.label || `Microphone ${index + 1}`,
        }));

      setMicrophones(inputs);

      setSelectedMicrophoneID((current) => {
        if (
          current &&
          inputs.some((input) => input.deviceId === current)
        ) {
          return current;
        }

        return (
          inputs.find((input) => input.deviceId === "default")?.deviceId ??
          inputs[0]?.deviceId ??
          ""
        );
      });
    } catch {
      // Browser dapat menyembunyikan label device
      // sebelum izin microphone diberikan.
    }
  }, []);

  useEffect(() => {
    void refreshMicrophones();
  }, [refreshMicrophones]);

  // Preview audio menggunakan Object URL.
  useEffect(() => {
    if (!audioBlob) {
      setAudioPreviewURL("");
      return;
    }

    const url = URL.createObjectURL(audioBlob);

    setAudioPreviewURL(url);

    return () => URL.revokeObjectURL(url);
  }, [audioBlob]);

  // Timer perekaman.
  useEffect(() => {
    if (!isRecording) return;

    const timer = window.setInterval(() => {
      setElapsedSeconds((current) => current + 1);
    }, 1_000);

    return () => window.clearInterval(timer);
  }, [isRecording]);

  const stopRecording = useCallback(() => {
    const recorder = recorderRef.current;

    if (
      recorder &&
      recorder.state !== "inactive"
    ) {
      recorder.stop();
    }
  }, []);

  // Batas maksimal durasi perekaman.
  useEffect(() => {
    if (
      isRecording &&
      elapsedSeconds >= MAX_RECORDING_SECONDS
    ) {
      stopRecording();
    }
  }, [
    elapsedSeconds,
    isRecording,
    stopRecording,
  ]);

  // Menyelesaikan sesi setelah assessment final.
  useEffect(() => {
    if (
      !session ||
      !isAssessmentFinal ||
      completedSessionRef.current === session.id
    ) {
      return;
    }

    completedSessionRef.current = session.id;

    void completePracticeSession(session.id)
      .then(setSession)
      .catch((error: unknown) => {
        console.error(
          "Failed to complete practice session",
          error,
        );
      });
  }, [session, isAssessmentFinal]);

  // Membersihkan microphone stream.
  const releaseStream = useCallback(
    (stream?: MediaStream | null) => {
      const active = stream ?? streamRef.current;

      active?.getTracks().forEach(
        (track) => track.stop(),
      );

      if (
        !stream ||
        streamRef.current === stream
      ) {
        streamRef.current = null;
      }
    },
    [],
  );

  // Memulai perekaman.
  async function startRecording() {
    setErrorMessage("");

    if (!selectedExercise) {
      setErrorMessage(
        "Pilih materi sebelum mulai merekam.",
      );
      return;
    }

    if (!navigator.mediaDevices?.getUserMedia) {
      setErrorMessage(
        "Akses microphone memerlukan localhost atau HTTPS dan browser yang mendukung getUserMedia.",
      );
      return;
    }

    if (typeof MediaRecorder === "undefined") {
      setErrorMessage(
        "Browser ini belum mendukung MediaRecorder. Gunakan Chrome atau Edge terbaru.",
      );
      return;
    }

    let activeStream: MediaStream | null = null;

    try {
      activeStream =
        await navigator.mediaDevices.getUserMedia({
          audio: {
            deviceId: selectedMicrophoneID
              ? { ideal: selectedMicrophoneID }
              : undefined,

            // Bisa dibandingkan on/off oleh pengguna.
            echoCancellation: enhanceCapture,
            noiseSuppression: enhanceCapture,

            // Mempertahankan dinamika volume suara.
            autoGainControl: false,

            channelCount: { ideal: 1 },
            sampleRate: { ideal: OUTPUT_SAMPLE_RATE },
          },
        });

      streamRef.current = activeStream;

      const audioTrack =
        activeStream.getAudioTracks()[0];

      const settings = audioTrack?.getSettings();

      setMicrophoneStatus([
        audioTrack?.label || "Default microphone",

        settings?.sampleRate
          ? `${Math.round(settings.sampleRate / 1_000)} kHz`
          : "sample rate default",

        settings?.channelCount
          ? `${settings.channelCount} channel`
          : "channel default",
      ].join(" · "));

      await refreshMicrophones();

      // Buat session jika belum ada.
      const nextSession =
        session ??
        await createPracticeSession(selectedExercise.id);

      setSession(nextSession);

      // Pilih MIME type yang didukung browser.
      const supportedType = RECORDER_MIME_TYPES.find(
        (type) => MediaRecorder.isTypeSupported(type),
      );

      const recorder = new MediaRecorder(
        activeStream,
        {
          ...(supportedType
            ? { mimeType: supportedType }
            : {}),

          audioBitsPerSecond: 128_000,
        },
      );

      chunksRef.current = [];

      setAudioBlob(null);
      setElapsedSeconds(0);

      completedSessionRef.current = null;

      recorder.ondataavailable = (
        event: BlobEvent,
      ) => {
        if (event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onerror = () => {
        setErrorMessage(
          "Browser mengalami kesalahan ketika merekam audio. Coba pilih microphone lain.",
        );

        setIsRecording(false);

        releaseStream(activeStream);

        recorderRef.current = null;
      };

      recorder.onstop = () => {
        const sourceBlob = new Blob(
          chunksRef.current,
          {
            type:
              recorder.mimeType ||
              supportedType ||
              "audio/webm",
          },
        );

        setIsRecording(false);
        setIsPreparingAudio(true);

        // Konversi ke WAV sebelum disimpan sebagai preview.
        void normalizeRecordingToWav(sourceBlob)
          .then((wav) => {
            setAudioBlob(wav);
            setErrorMessage("");
          })
          .catch((error: unknown) => {
            setAudioBlob(null);

            setErrorMessage(
              getPracticeErrorMessage(error),
            );
          })
          .finally(() => {
            setIsPreparingAudio(false);

            releaseStream(activeStream);

            recorderRef.current = null;
          });
      };

      recorderRef.current = recorder;

      recorder.start(250);

      setIsRecording(true);
    } catch (error) {
      releaseStream(activeStream);

      setIsRecording(false);

      setErrorMessage(
        getPracticeErrorMessage(error),
      );
    }
  }

  // Upload WAV ke Assessment Service.
  async function handleUpload() {
    if (
      !audioBlob ||
      !session ||
      !selectedExercise
    ) {
      setErrorMessage(
        "Rekam suara dan pastikan sesi latihan sudah dibuat.",
      );
      return;
    }

    if (audioBlob.size > MAX_AUDIO_BYTES) {
      setErrorMessage(
        "Ukuran audio melebihi batas 10 MB.",
      );
      return;
    }

    setIsUploading(true);
    setErrorMessage("");

    try {
      const audioFile = new File(
        [audioBlob],
        "koto-practice.wav",
        {
          type: "audio/wav",
          lastModified: Date.now(),
        },
      );

      const created = await uploadAssessment(
        session.id,
        selectedExercise.id,
        audioFile,
      );

      setAssessmentID(created.id);

      queryClient.setQueryData(
        ["assessment", created.id],
        created,
      );
    } catch (error) {
      setErrorMessage(
        getPracticeErrorMessage(error),
      );
    } finally {
      setIsUploading(false);
    }
  }

  // Reset untuk percobaan baru.
  function resetPractice() {
    if (
      isRecording ||
      isPreparingAudio ||
      isUploading
    ) {
      return;
    }

    setAudioBlob(null);
    setSession(null);
    setAssessmentID(null);
    setElapsedSeconds(0);
    setErrorMessage("");
    setMicrophoneStatus("");

    completedSessionRef.current = null;
  }

  function handleExerciseChange(nextID: string) {
    if (
      hasLockedSession ||
      isRecording ||
      isPreparingAudio ||
      isUploading
    ) {
      return;
    }

    setSelectedExerciseID(nextID);

    setSearchParams(
      nextID ? { exerciseId: nextID } : {},
      { replace: true },
    );

    setAudioBlob(null);
    setAssessmentID(null);
    setElapsedSeconds(0);
    setErrorMessage("");
    setMicrophoneStatus("");
  }

  // Mematikan microphone ketika halaman ditutup.
  useEffect(() => {
    return () => {
      const recorder = recorderRef.current;

      if (
        recorder &&
        recorder.state !== "inactive"
      ) {
        recorder.stop();
      }

      releaseStream();
    };
  }, [releaseStream]);

  const status = assessment?.status;

  return (
    <motion.div
      className="content-area practice-page"
      initial={{ opacity: 0, y: 11 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <ModuleIntro
        eyebrow="PRONUNCIATION STUDIO"
        title="Let's find your voice."
        description="Dengarkan, ucapkan, rekam, dan amati feedback pelafalan bahasa Jepangmu."
      />

      <section className="practice-hero">
        <div>
          <span className="practice-hero-kicker">
            <Waves size={14} />
            YOUR PERSONAL SPEAKING SPACE
          </span>

          <h2>
            Speak naturally.
            <br />
            Improve confidently.
          </h2>

          <p>
            Fokus pada satu kalimat. Rekam suaramu
            dan lihat hasil evaluasi dari engine.
          </p>
        </div>

        <div
          className="practice-hero-art"
          aria-hidden="true"
        >
          <div className="practice-hero-ring" />

          <motion.div
            className="practice-hero-kanji"
            animate={{
              y: [0, -7, 0],
              rotate: [-7, -3, -7],
            }}
            transition={{
              duration: 4,
              repeat: Infinity,
              ease: "easeInOut",
            }}
          >
            声
          </motion.div>

          <span>あ</span>
        </div>
      </section>

      <div className="practice-layout">
        <section className="practice-main-card">
          <div className="practice-card-heading">
            <div>
              <span className="practice-section-kicker">
                <Target size={13} />
                PRACTICE MATERIAL
              </span>

              <h2>Choose your sentence.</h2>

              <p>
                Pilih kalimat yang ingin kamu latih.
              </p>
            </div>

            <span className="practice-step-badge">
              01 / PRACTICE
            </span>
          </div>

          {exerciseListQuery.isPending ? (
            <div className="practice-inline-state">
              <LoaderCircle
                className="practice-spin"
                size={18}
              />
              Memuat daftar materi…
            </div>
          ) : exerciseListQuery.isError ? (
            <div className="practice-inline-error">
              <AlertCircle size={17} />

              {getPracticeErrorMessage(
                exerciseListQuery.error,
              )}

              <button
                type="button"
                onClick={() => void exerciseListQuery.refetch()}
              >
                Coba lagi
              </button>
            </div>
          ) : exercises.length === 0 ? (
            <div className="practice-inline-state">
              Belum ada materi aktif yang dapat dilatih.
            </div>
          ) : (
            <label className="practice-select-label">
              <span>Pilih materi</span>

              <div className="practice-select-wrap">
                <select
                  value={selectedExerciseID}
                  onChange={(event) =>
                    handleExerciseChange(event.target.value)
                  }
                  disabled={
                    hasLockedSession ||
                    isRecording ||
                    isPreparingAudio ||
                    isUploading
                  }
                >
                  {exercises.map((exercise) => (
                    <option
                      key={exercise.id}
                      value={exercise.id}
                    >
                      {exercise.jlpt_level || "JP"} ·{" "}
                      {exercise.sentence_ja}
                    </option>
                  ))}
                </select>

                <ChevronDown size={15} />
              </div>
            </label>
          )}

          {exerciseQuery.isError && (
            <div className="practice-inline-error">
              <AlertCircle size={16} />
              {getPracticeErrorMessage(exerciseQuery.error)}
            </div>
          )}

          {exerciseQuery.isPending &&
            selectedExerciseID &&
            !selectedExercise && (
              <div className="practice-inline-state">
                <LoaderCircle
                  className="practice-spin"
                  size={18}
                />
                Memuat detail kalimat…
              </div>
            )}

          {selectedExercise && (
            <motion.article
              key={selectedExercise.id}
              className="practice-sentence-card"
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.22 }}
            >
              <div className="practice-sentence-meta">
                <span>
                  {selectedExercise.jlpt_level || "Japanese"}
                </span>

                <span>
                  {formatTopic(selectedExercise.topic)}
                </span>
              </div>

              <div className="practice-japanese">
                {selectedExercise.sentence_ja}
              </div>

              <div className="practice-kana">
                {selectedExercise.reading_kana ||
                  "Bacaan kana belum tersedia"}
              </div>

              <div className="practice-romaji">
                {selectedExercise.romaji ||
                  "Romaji belum tersedia"}
              </div>

              <div className="practice-translation">
                <span>MEANING</span>

                <p>
                  {selectedExercise.translation ||
                    "Terjemahan belum tersedia."}
                </p>
              </div>
            </motion.article>
          )}

          <div className="practice-recorder-section">
            <div className="practice-recorder-heading">
              <div>
                <span className="practice-section-kicker">
                  <Mic size={13} />
                  VOICE RECORDING
                </span>

                <h3>Give it a try.</h3>

                <p>
                  Ucapkan kalimat dengan volume dan tempo
                  yang nyaman.
                </p>
              </div>

              <div
                className={`practice-recording-state ${
                  isRecording ? "is-live" : ""
                }`}
              >
                <i />

                {isRecording
                  ? "RECORDING"
                  : isPreparingAudio
                    ? "PREPARING"
                    : "READY"}
              </div>
            </div>

            <div className="practice-microphone-settings">
              <label>
                <span>Input microphone</span>

                <select
                  value={selectedMicrophoneID}
                  onChange={(event) =>
                    setSelectedMicrophoneID(event.target.value)
                  }
                  disabled={
                    isRecording ||
                    isPreparingAudio ||
                    hasLockedSession
                  }
                >
                  {microphones.length === 0 && (
                    <option value="">
                      Default microphone
                    </option>
                  )}

                  {microphones.map((device, index) => (
                    <option
                      key={device.deviceId || `mic-${index}`}
                      value={device.deviceId}
                    >
                      {device.label ||
                        `Microphone ${index + 1}`}
                    </option>
                  ))}
                </select>
              </label>

              <label className="practice-enhancement-toggle">
                <input
                  type="checkbox"
                  checked={enhanceCapture}
                  onChange={(event) =>
                    setEnhanceCapture(event.target.checked)
                  }
                  disabled={
                    isRecording ||
                    isPreparingAudio ||
                    hasLockedSession
                  }
                />

                <span>Browser voice cleanup</span>
              </label>

              <button
                type="button"
                className="practice-refresh-devices"
                onClick={() => void refreshMicrophones()}
                disabled={isRecording || isPreparingAudio}
                aria-label="Refresh microphone list"
              >
                <RefreshCw size={14} />
              </button>
            </div>

            {microphoneStatus && (
              <p className="practice-microphone-status">
                <ShieldCheck size={13} />
                {microphoneStatus}
              </p>
            )}

            <div
              className={`practice-recorder-visual ${
                isRecording ? "is-recording" : ""
              }`}
            >
              <div className="practice-recorder-halo" />

              <div className="practice-recorder-icon">
                {isRecording ? (
                  <AudioLines size={28} />
                ) : isPreparingAudio ? (
                  <LoaderCircle
                    className="practice-spin"
                    size={27}
                  />
                ) : (
                  <Mic size={28} />
                )}
              </div>
            </div>

            <div
              className="practice-waveform"
              aria-hidden="true"
            >
              {Array.from({ length: 35 }, (_, index) => (
                <span
                  key={index}
                  style={{
                    animationDelay: `${index * 0.035}s`,
                    height: `${9 + ((index * 13) % 25)}px`,
                  }}
                />
              ))}
            </div>

            <div className="practice-recorder-timer">
              {formatDuration(elapsedSeconds)}
              <span> / 01:00</span>
            </div>

            <p className="practice-recorder-hint">
              {isRecording
                ? "Sedang merekam. Tekan selesai setelah kalimat terucap."
                : isPreparingAudio
                  ? "Mengonversi audio ke PCM WAV mono…"
                  : audioBlob
                    ? "Rekaman siap diputar dan dikirim untuk dinilai."
                    : "Izinkan akses microphone, lalu mulai merekam."}
            </p>

            {audioBlob && audioPreviewURL && (
              <div className="practice-preview-card">
                <div className="practice-preview-title">
                  <Headphones size={15} />
                  Preview your recording
                </div>

                <audio
                  controls
                  preload="metadata"
                  src={audioPreviewURL}
                />

                <div className="practice-preview-meta">
                  {(audioBlob.size / 1024).toFixed(0)} KB
                  {" · "}
                  PCM WAV · Mono · 48 kHz
                </div>
              </div>
            )}

            <div className="practice-recorder-actions">
              {!isRecording &&
                !audioBlob &&
                !assessmentID && (
                  <button
                    type="button"
                    className="practice-primary-button"
                    onClick={() => void startRecording()}
                    disabled={
                      !selectedExercise ||
                      isPreparingAudio ||
                      isUploading
                    }
                  >
                    <Mic size={16} />
                    Mulai rekam
                  </button>
                )}

              {isRecording && (
                <button
                  type="button"
                  className="practice-stop-button"
                  onClick={stopRecording}
                >
                  <Square
                    size={14}
                    fill="currentColor"
                  />
                  Selesai merekam
                </button>
              )}

              {audioBlob &&
                !assessmentID &&
                !isRecording && (
                  <>
                    <button
                      type="button"
                      className="practice-secondary-button"
                      onClick={() => void startRecording()}
                      disabled={
                        isUploading ||
                        isPreparingAudio
                      }
                    >
                      <RotateCcw size={14} />
                      Rekam ulang
                    </button>

                    <button
                      type="button"
                      className="practice-primary-button"
                      onClick={() => void handleUpload()}
                      disabled={
                        isUploading ||
                        isPreparingAudio ||
                        !session
                      }
                    >
                      {isUploading ? (
                        <LoaderCircle
                          className="practice-spin"
                          size={16}
                        />
                      ) : (
                        <ArrowRight size={16} />
                      )}

                      {isUploading
                        ? "Mengirim…"
                        : "Nilai pelafalan"}
                    </button>
                  </>
                )}

              {assessmentID && isAssessmentFinal && (
                <button
                  type="button"
                  className="practice-primary-button"
                  onClick={resetPractice}
                >
                  <RefreshCw size={15} />
                  Latihan lagi
                </button>
              )}
            </div>

            <div className="practice-recording-limits">
              <span>MAX 60 SEC</span>
              <span>MAX 10 MB</span>
              <span>OUTPUT PCM WAV</span>
            </div>
          </div>

          {errorMessage && (
            <div
              className="practice-error-banner"
              role="alert"
            >
              <AlertCircle size={16} />
              <span>{errorMessage}</span>
            </div>
          )}
        </section>

        <aside className="practice-aside">
          <section className="practice-aside-card practice-guide-card">
            <div className="practice-aside-icon">
              <Sparkles size={19} />
            </div>

            <span className="practice-aside-eyebrow">
              A LITTLE GUIDE
            </span>

            <h3>How to practice</h3>

            <div className="practice-guide-steps">
              <div>
                <b>01</b>
                <p>Baca kalimat dan pahami artinya.</p>
              </div>

              <div>
                <b>02</b>
                <p>
                  Ucapkan dengan suara normal,
                  jangan berteriak ke microphone.
                </p>
              </div>

              <div>
                <b>03</b>
                <p>
                  Dengarkan preview untuk memastikan
                  rekaman jelas.
                </p>
              </div>

              <div>
                <b>04</b>
                <p>Kirim rekaman dan pelajari feedback.</p>
              </div>
            </div>
          </section>

          <section className="practice-aside-card practice-engine-card">
            <div className="practice-engine-heading">
              <AudioLines size={17} />
              ASSESSMENT ENGINE
            </div>

            <h3>Pronunciada</h3>

            <p>
              Engine menganalisis rekaman berdasarkan
              kalimat referensi dan mengembalikan skor
              serta detail yang tersedia.
            </p>

            <div className="practice-engine-tags">
              <span>Accuracy</span>
              <span>Fluency</span>
              <span>Prosody</span>
              <span>Completeness</span>
            </div>
          </section>
        </aside>
      </div>

      {assessmentID && (
        <motion.section
          className="practice-assessment-panel"
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <div className="practice-assessment-heading">
            <div>
              <span className="practice-section-kicker">
                <Target size={13} />
                YOUR ASSESSMENT
              </span>

              <h2>Pronunciation analysis</h2>

              <p>
                Hasil ditampilkan ketika worker
                menyelesaikan pemrosesan audio.
              </p>
            </div>

            <span
              className={`practice-status-pill status-${
                status ?? "queued"
              }`}
            >
              {(isAssessmentActive ||
                assessmentQuery.isPending) && (
                <LoaderCircle
                  className="practice-spin"
                  size={13}
                />
              )}

              {getAssessmentStatusLabel(status)}
            </span>
          </div>

          {assessmentQuery.isError && (
            <div
              className="practice-error-banner"
              role="alert"
            >
              <AlertCircle size={16} />

              <span>
                {getPracticeErrorMessage(
                  assessmentQuery.error,
                )}
              </span>

              <button
                type="button"
                onClick={() =>
                  void assessmentQuery.refetch()
                }
              >
                Coba lagi
              </button>
            </div>
          )}

          {isAssessmentActive ||
          assessmentQuery.isPending ? (
            <div className="practice-processing-state">
              <motion.div
                animate={{ rotate: 360 }}
                transition={{
                  duration: 6,
                  repeat: Infinity,
                  ease: "linear",
                }}
              >
                <AudioLines size={34} />
              </motion.div>

              <div>
                <strong>
                  {status === "processing"
                    ? "Analyzing your pronunciation…"
                    : "Your recording is in the queue…"}
                </strong>

                <p>
                  Jangan kirim ulang rekaman yang sama.
                  Sistem sedang memproses permintaan ini.
                </p>
              </div>
            </div>
          ) : assessment ? (
            <AssessmentResult assessment={assessment} />
          ) : null}
        </motion.section>
      )}

      <footer className="practice-disclaimer">
        <MicOff size={13} />
        Hasil penilaian bersifat estimasi model dan
        tidak menggantikan evaluasi pengajar bahasa Jepang.
      </footer>
    </motion.div>
  );
}
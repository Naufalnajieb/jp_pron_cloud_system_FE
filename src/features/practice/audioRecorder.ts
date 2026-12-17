export interface RecordingResult {
  blob: Blob;
  durationSeconds: number;
  sourceSampleRate: number;
  peakLevel: number;
  rmsLevel: number;
}

interface AudioWorkletMessage {
  type: "samples" | "flushed";
  samples?: ArrayBuffer;
}

const TARGET_SAMPLE_RATE = 16000;

// Mengubah sampel audio menjadi WAV PCM 16-bit mono.
function encodeWav(
  samples: Float32Array,
  sampleRate: number,
): Blob {
  const dataLength = samples.length * 2;
  const buffer = new ArrayBuffer(44 + dataLength);
  const view = new DataView(buffer);

  const writeText = (offset: number, value: string) => {
    for (let i = 0; i < value.length; i++) {
      view.setUint8(offset + i, value.charCodeAt(i));
    }
  };

  writeText(0, "RIFF");
  view.setUint32(4, 36 + dataLength, true);
  writeText(8, "WAVE");
  writeText(12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true);
  view.setUint16(22, 1, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true);
  view.setUint16(32, 2, true);
  view.setUint16(34, 16, true);
  writeText(36, "data");
  view.setUint32(40, dataLength, true);

  let offset = 44;

  for (const sample of samples) {
    const clamped = Math.max(-1, Math.min(1, sample));
    const pcm = clamped < 0
      ? clamped * 32768
      : clamped * 32767;

    view.setInt16(offset, pcm, true);
    offset += 2;
  }

  return new Blob([buffer], { type: "audio/wav" });
}

// Mengubah sample rate audio sebelum disimpan sebagai WAV.
function resampleAudio(
  input: Float32Array,
  sourceRate: number,
  targetRate: number,
): Float32Array {
  if (sourceRate === targetRate) return input.slice();

  const ratio = sourceRate / targetRate;
  const output = new Float32Array(
    Math.max(1, Math.round(input.length / ratio)),
  );

  for (let i = 0; i < output.length; i++) {
    const start = Math.floor(i * ratio);
    const end = Math.min(
      input.length,
      Math.ceil((i + 1) * ratio),
    );

    let sum = 0;
    let count = 0;

    for (let j = start; j < end; j++) {
      sum += input[j];
      count++;
    }

    output[i] = count > 0 ? sum / count : 0;
  }

  return output;
}

export class PcmAudioRecorder {
  private stream: MediaStream | null = null;
  private context: AudioContext | null = null;
  private source: MediaStreamAudioSourceNode | null = null;
  private processor: AudioWorkletNode | null = null;
  private silentGain: GainNode | null = null;

  private chunks: Float32Array[] = [];
  private startedAt = 0;
  private sourceSampleRate = TARGET_SAMPLE_RATE;

  private peakLevel = 0;
  private sumSquares = 0;
  private sampleCount = 0;

  // Callback untuk memperbarui indikator level suara mikrofon.
  private readonly onLevel?: (level: number) => void;

  constructor(onLevel?: (level: number) => void) {
    this.onLevel = onLevel;
  }

  async start(): Promise<void> {
    if (!navigator.mediaDevices?.getUserMedia) {
      throw new Error(
        "Browser tidak mendukung akses mikrofon. Gunakan localhost atau HTTPS.",
      );
    }

    if (this.stream) {
      throw new Error("Perekaman sedang berjalan.");
    }

    try {
      // Meminta akses mikrofon dengan pemrosesan otomatis dinonaktifkan.
      this.stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          channelCount: { ideal: 1 },
          sampleRate: { ideal: 48000 },
          echoCancellation: false,
          noiseSuppression: false,
          autoGainControl: false,
        },
      });

      this.context = new AudioContext({
        latencyHint: "interactive",
      });

      await this.context.audioWorklet.addModule(
        "/audio-capture.worklet.js",
      );

      this.sourceSampleRate = this.context.sampleRate;
      this.source = this.context.createMediaStreamSource(
        this.stream,
      );

      this.processor = new AudioWorkletNode(
        this.context,
        "koto-pcm-capture",
      );

      this.silentGain = this.context.createGain();
      this.silentGain.gain.value = 0;

      this.processor.port.onmessage = (
        event: MessageEvent<AudioWorkletMessage>,
      ) => {
        if (
          event.data.type !== "samples" ||
          !event.data.samples
        ) {
          return;
        }

        const samples = new Float32Array(event.data.samples);
        this.chunks.push(samples);

        let localSquares = 0;

        for (const sample of samples) {
          const absolute = Math.abs(sample);

          this.peakLevel = Math.max(
            this.peakLevel,
            absolute,
          );

          this.sumSquares += sample * sample;
          localSquares += sample * sample;
          this.sampleCount++;
        }

        if (samples.length > 0) {
          this.onLevel?.(
            Math.sqrt(localSquares / samples.length),
          );
        }
      };

      this.source.connect(this.processor);
      this.processor.connect(this.silentGain);
      this.silentGain.connect(this.context.destination);

      await this.context.resume();

      this.chunks = [];
      this.peakLevel = 0;
      this.sumSquares = 0;
      this.sampleCount = 0;
      this.startedAt = performance.now();
    } catch (error) {
      await this.release();
      throw error;
    }
  }

  async stop(): Promise<RecordingResult> {
    if (!this.processor || !this.context) {
      throw new Error("Tidak ada rekaman yang aktif.");
    }

    const processor = this.processor;

    // Meminta AudioWorklet mengirim sisa sampel terakhir.
    const flushPromise = new Promise<void>((resolve) => {
      const handler = (event: MessageEvent<AudioWorkletMessage>) => {
        if (event.data.type === "flushed") {
          processor.port.removeEventListener("message", handler);
          resolve();
        }
      };

      processor.port.addEventListener("message", handler);
      processor.port.postMessage({ type: "flush" });
    });

    await Promise.race([
      flushPromise,
      new Promise<void>((resolve) =>
        window.setTimeout(resolve, 1000),
      ),
    ]);

    const totalLength = this.chunks.reduce(
      (total, chunk) => total + chunk.length,
      0,
    );

    const combined = new Float32Array(totalLength);
    let offset = 0;

    for (const chunk of this.chunks) {
      combined.set(chunk, offset);
      offset += chunk.length;
    }

    const result: RecordingResult = {
      blob: new Blob(),
      durationSeconds:
        (performance.now() - this.startedAt) / 1000,
      sourceSampleRate: this.sourceSampleRate,
      peakLevel: this.peakLevel,
      rmsLevel: this.sampleCount
        ? Math.sqrt(this.sumSquares / this.sampleCount)
        : 0,
    };

    await this.release();

    if (!combined.length) {
      throw new Error("Rekaman kosong. Periksa mikrofon.");
    }

    const samples = resampleAudio(
      combined,
      result.sourceSampleRate,
      TARGET_SAMPLE_RATE,
    );

    result.blob = encodeWav(samples, TARGET_SAMPLE_RATE);

    return result;
  }

  async cancel(): Promise<void> {
    await this.release();
    this.chunks = [];
  }

  // Melepaskan seluruh resource mikrofon dan AudioContext.
  private async release(): Promise<void> {
    this.processor?.disconnect();
    this.source?.disconnect();
    this.silentGain?.disconnect();
    this.processor?.port.close();

    this.stream?.getTracks().forEach((track) => track.stop());

    const context = this.context;

    this.stream = null;
    this.context = null;
    this.source = null;
    this.processor = null;
    this.silentGain = null;

    if (context && context.state !== "closed") {
      await context.close();
    }
  }
}
class KotoPcmCapture extends AudioWorkletProcessor {
  constructor() {
    super();
    this.chunkSize = 2048;
    this.buffer = new Float32Array(this.chunkSize);
    this.offset = 0;

    this.port.onmessage = (event) => {
      if (event.data?.type === "flush") {
        this.flushSamples();
        this.port.postMessage({ type: "flushed" });
      }
    };
  }

  // Mengirim sampel PCM ke thread utama setiap buffer terisi.
  flushSamples() {
    if (this.offset === 0) return;

    const chunk = this.buffer.slice(0, this.offset);

    this.port.postMessage(
      { type: "samples", samples: chunk.buffer },
      [chunk.buffer],
    );

    this.buffer.fill(0);
    this.offset = 0;
  }

  // Menggabungkan kanal input menjadi mono sebelum dikirim.
  process(inputs) {
    const channels = inputs[0];
    if (!channels || channels.length === 0) return true;

    const frameCount = channels[0].length;
    const channelCount = channels.length;

    for (let frame = 0; frame < frameCount; frame += 1) {
      let sample = 0;

      for (let channel = 0; channel < channelCount; channel += 1) {
        sample += channels[channel][frame] || 0;
      }

      this.buffer[this.offset] = sample / channelCount;
      this.offset += 1;

      if (this.offset === this.chunkSize) {
        this.flushSamples();
      }
    }

    return true;
  }
}

registerProcessor("koto-pcm-capture", KotoPcmCapture);
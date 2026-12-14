class PCMProcessor extends AudioWorkletProcessor {
  constructor() {
    super();

    this.buffer = new Float32Array(2048);
    this.offset = 0;
    this.finalized = false;
    this.muted = false;
    this.epoch = 0;

    this.port.onmessage = (event) => {
      const message = event.data;

      if (message?.type === "set-muted") {
        if (this.finalized) return;

        this.muted = message.muted === true;
        this.epoch = message.epoch;

        this.offset = 0;
        this.buffer.fill(0);

        return;
      }

      if (message?.type === "flush") {
        if (this.finalized) return;

        this.finalized = true;

        if (!this.muted && this.offset > 0) {
          this.emitAudio(
            this.buffer.slice(0, this.offset)
          );
        }

        this.offset = 0;
        this.buffer.fill(0);

        this.port.postMessage({
          type: "flush-complete",
        });
      }
    };
  }

  emitAudio(samples) {
    this.port.postMessage(
      {
        type: "audio",
        epoch: this.epoch,
        samples,
      },
      [samples.buffer]
    );
  }

  process(inputs) {
    if (this.finalized || this.muted) {
      return true;
    }

    const input = inputs[0]?.[0];

    if (!input) return true;

    for (let i = 0; i < input.length; i++) {
      this.buffer[this.offset++] = input[i];

      if (this.offset === this.buffer.length) {
        this.emitAudio(this.buffer.slice());
        this.offset = 0;
      }
    }

    return true;
  }
}

registerProcessor("pcm-processor", PCMProcessor);

export function safelyDisconnect(
  node: AudioNode | null | undefined
) {
  try {
    node?.disconnect();
  } catch {
    // Node may already be disconnected.
  }
}

export function safelyStopStream(
  stream: MediaStream | null | undefined
) {
  if (!stream) return;

  for (const track of stream.getTracks()) {
    track.onended = null;

    try {
      track.stop();
    } catch {
      // Continue releasing remaining tracks.
    }
  }
}

export function safelyStopSource(
  source: AudioBufferSourceNode
) {
  source.onended = null;

  try {
    source.stop();
  } catch {
    // Source may already be stopped.
  }

  safelyDisconnect(source);
}

export function safelyDisposeWorklet(
  worklet: AudioWorkletNode | null | undefined
) {
  if (!worklet) return;

  worklet.onprocessorerror = null;
  worklet.port.onmessage = null;
  worklet.port.onmessageerror = null;

  try {
    worklet.port.close();
  } catch {
    // Port may already be closed.
  }

  safelyDisconnect(worklet);
}

export function safelyCloseAudioContext(
  context: AudioContext | null | undefined
) {
  if (!context || context.state === "closed") return;

  try {
    void context.close().catch(() => undefined);
  } catch {
    // Context may already be closing.
  }
}

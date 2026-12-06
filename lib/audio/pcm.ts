
export function resampleAudio(
  input: Float32Array,
  sourceRate: number,
  targetRate = 16000
): Float32Array {
  if (sourceRate === targetRate) return input;

  const ratio = sourceRate / targetRate;

  const output = new Float32Array(
    Math.floor(input.length / ratio)
  );

  for (let i = 0; i < output.length; i++) {
    const position = i * ratio;
    const index = Math.floor(position);
    const fraction = position - index;

    const first = input[index] ?? 0;
    const second = input[index + 1] ?? first;

    output[i] = first + (second - first) * fraction;
  }

  return output;
}

export function encodePCM(input: Float32Array): string {
  const buffer = new ArrayBuffer(input.length * 2);
  const view = new DataView(buffer);

  for (let i = 0; i < input.length; i++) {
    const sample = Math.max(-1, Math.min(1, input[i]));

    view.setInt16(
      i * 2,
      sample < 0 ? sample * 32768 : sample * 32767,
      true
    );
  }

  const bytes = new Uint8Array(buffer);
  let binary = "";

  for (const byte of bytes) {
    binary += String.fromCharCode(byte);
  }

  return btoa(binary);
}

export function decodePCM(base64: string): Float32Array {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);

  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }

  const view = new DataView(bytes.buffer);

  const output = new Float32Array(
    Math.floor(bytes.length / 2)
  );

  for (let i = 0; i < output.length; i++) {
    output[i] = view.getInt16(i * 2, true) / 32768;
  }

  return output;
}


import { GoogleGenAI, Modality } from "@google/genai";

const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;
const model = process.env.GEMINI_LIVE_MODEL;

if (!apiKey || !model) {
  console.error("Missing Gemini environment variables.");
  process.exit(1);
}

const ai = new GoogleGenAI({
  apiKey,
  httpOptions: {
    apiVersion: "v1beta",
  },
});

let session;
let audioReceived = false;

const timeout = setTimeout(() => {
  console.error("Live API test timed out.");
  session?.close();
  process.exit(1);
}, 45000);

try {
  console.log("Testing model:", model);

  session = await ai.live.connect({
    model,

    config: {
      responseModalities: [Modality.AUDIO],
      outputAudioTranscription: {},

      systemInstruction:
        "You are a professional mock interviewer. " +
        "Speak in English. Ask one short frontend " +
        "developer interview question.",
    },

    callbacks: {
      onopen() {
        console.log("WebSocket connected.");
      },

      onmessage(message) {
        if (message.setupComplete) {
          console.log("Session setup completed.");
        }

        const content = message.serverContent;

        if (!content) return;

        for (const part of content.modelTurn?.parts ?? []) {
          if (
            part.inlineData?.mimeType?.startsWith("audio/")
          ) {
            if (!audioReceived) {
              console.log("Audio response received.");
              audioReceived = true;
            }
          }
        }

        if (content.outputTranscription?.text) {
          process.stdout.write(
            content.outputTranscription.text
          );
        }

        if (content.turnComplete) {
          clearTimeout(timeout);

          console.log("\n");
          console.log(
            audioReceived
              ? "SUCCESS: Gemini Live audio is working."
              : "WARNING: No audio was received."
          );

          process.exitCode = audioReceived ? 0 : 1;
          session?.close();
        }
      },

      onerror(error) {
        console.error(
          "Live API error:",
          error.message || "Unknown connection error"
        );
        process.exitCode = 1;
      },

      onclose(event) {
        clearTimeout(timeout);
        console.log(
          "Connection closed:",
          event.code,
          event.reason
        );

        if (!audioReceived) {
          process.exitCode = 1;
        }
      },
    },
  });

  session.sendRealtimeInput({
    text: "Please begin my mock interview.",
  });
} catch (error) {
  clearTimeout(timeout);

  console.error(
    "Connection failed:",
    error instanceof Error
      ? error.message
      : "Unknown error"
  );

  session?.close();
  process.exitCode = 1;
}


import "server-only";

import { GoogleGenAI } from "@google/genai";

export function getGeminiLiveClient() {
  const apiKey = process.env.GOOGLE_GENERATIVE_AI_API_KEY;

  if (!apiKey) {
    throw new Error("Google AI API key is not configured.");
  }

  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      apiVersion: "v1alpha",
    },
  });
}

export function getGeminiLiveModel() {
  const model = process.env.GEMINI_LIVE_MODEL;

  if (!model) {
    throw new Error("Gemini Live model is not configured.");
  }

  return model;
}

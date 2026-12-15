import "server-only";

import { google } from "@ai-sdk/google";

function requireModel(
  value: string | undefined,
  label: string
): string {
  const modelId = value?.trim();

  if (!modelId) {
    throw new Error(`${label} AI model is not configured.`);
  }

  return modelId;
}

export function getInterviewModelConfig() {
  return {
    primaryModel: requireModel(
      process.env.GEMINI_INTERVIEW_MODEL,
      "Interview"
    ),

    fallbackModel:
      process.env.GEMINI_INTERVIEW_FALLBACK_MODEL?.trim() ||
      undefined,

    primaryTimeoutMs: 25_000,
    fallbackTimeoutMs: 25_000,
    totalTimeoutMs: 60_000,
  };
}

export function getFeedbackModelConfig() {
  return {
    primaryModel: requireModel(
      process.env.GEMINI_FEEDBACK_MODEL,
      "Feedback"
    ),

    fallbackModel:
      process.env.GEMINI_FEEDBACK_FALLBACK_MODEL?.trim() ||
      undefined,

    primaryTimeoutMs: 40_000,
    fallbackTimeoutMs: 40_000,
    totalTimeoutMs: 90_000,
  };
}

export function getInterviewModel() {
  return google(
    getInterviewModelConfig().primaryModel
  );
}

export function getFeedbackModel() {
  return google(
    getFeedbackModelConfig().primaryModel
  );
}

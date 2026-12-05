
import "server-only";

import { google } from "@ai-sdk/google";

export function getInterviewModel() {
  const modelId = process.env.GEMINI_INTERVIEW_MODEL;

  if (!modelId) {
    throw new Error("Interview AI model is not configured.");
  }

  return google(modelId);
}

export function getFeedbackModel() {
  const modelId = process.env.GEMINI_FEEDBACK_MODEL;

  if (!modelId) {
    throw new Error("Feedback AI model is not configured.");
  }

  return google(modelId);
}

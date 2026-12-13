"use server";

import { processInterviewFeedback } from "@/lib/feedback-service";
import type { FeedbackRequest } from "@/lib/schemas/feedback";

export async function completeInterview(
  input: FeedbackRequest
) {
  return processInterviewFeedback(input);
}

"use server";

import {
  discoverPendingFeedback,
  type FeedbackDiscoveryResult,
} from "@/lib/feedback-discovery";

export async function findPendingFeedback(
  interviewId: string
): Promise<FeedbackDiscoveryResult> {
  return discoverPendingFeedback(interviewId);
}

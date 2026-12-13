"use server";

import { z } from "zod";

import { db } from "@/firebase/admin";
import { processInterviewFeedback } from "@/lib/feedback-service";
import { feedbackRequestSchema } from "@/lib/schemas/feedback";
import { validateTranscript } from "@/lib/transcript";
import { getCurrentUser } from "@/lib/actions/auth.action";
import { assertAccountWritable } from "@/lib/account-guard";

import {
  isFeedbackProcessingLeaseActive,
  type FeedbackAttemptStatus,
} from "@/lib/feedback-recovery";

const statusRequestSchema = z.object({
  interviewId: z
    .string()
    .min(1)
    .max(128)
    .regex(/^[a-zA-Z0-9_-]+$/),

  attemptId: z.uuid(),
});

type StatusResult =
  | {
      success: true;
      status: FeedbackAttemptStatus;
      feedbackId?: string;
    }
  | {
      success: false;
      error: string;
    };

export async function getFeedbackAttemptStatus(
  input: {
    interviewId: string;
    attemptId: string;
  }
): Promise<StatusResult> {
  const user = await getCurrentUser();

  if (!user) {
    return {
      success: false,
      error: "Please sign in to check your feedback.",
    };
  }

  const parsed = statusRequestSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      error: "Invalid interview attempt.",
    };
  }

  const { interviewId, attemptId } = parsed.data;

  const documentId = `${user.id}_${attemptId}`;

  const interviewRef = db
    .collection("interviews")
    .doc(interviewId);

  const attemptRef = db
    .collection("interviewAttempts")
    .doc(documentId);

  const feedbackRef = db
    .collection("feedback")
    .doc(documentId);

  try {
    return await db.runTransaction(
      async (tx): Promise<StatusResult> => {
        await assertAccountWritable(tx, user.id);

        const interview = await tx.get(interviewRef);

        if (
          !interview.exists ||
          interview.data()?.userId !== user.id
        ) {
          return {
            success: false,
            error: "Interview not found or access denied.",
          };
        }

        const attempt = await tx.get(attemptRef);
        const data = attempt.data();

        if (!attempt.exists || !data) {
          return {
            success: true,
            status: "not-found",
          };
        }

        if (
          data.userId !== user.id ||
          data.interviewId !== interviewId
        ) {
          return {
            success: false,
            error: "Invalid interview attempt.",
          };
        }

        if (data.status === "deleted") {
          return {
            success: true,
            status: "deleted",
          };
        }

        if (data.status === "completed") {
          const feedback = await tx.get(feedbackRef);
          const report = feedback.data();

          if (
            !feedback.exists ||
            report?.userId !== user.id ||
            report?.interviewId !== interviewId
          ) {
            return {
              success: false,
              error: "The saved feedback report is unavailable.",
            };
          }

          return {
            success: true,
            status: "completed",
            feedbackId: feedbackRef.id,
          };
        }

        if (data.status === "processing") {
          return {
            success: true,
            status: isFeedbackProcessingLeaseActive(
              data.updatedAt
            )
              ? "processing"
              : "retryable",
          };
        }

        if (data.status === "failed") {
          return {
            success: true,
            status: "retryable",
          };
        }

        return {
          success: false,
          error: "Unknown interview attempt status.",
        };
      }
    );
  } catch (error) {
    console.error(
      "Feedback status lookup failed:",
      error instanceof Error
        ? error.name
        : "UnknownError"
    );

    return {
      success: false,
      error: "Unable to check feedback status. Please try again.",
    };
  }
}

export async function retrySavedFeedback(input: {
  interviewId: string;
  attemptId: string;
}) {
  const user = await getCurrentUser();

  if (!user) {
    return {
      success: false,
      error: "Please sign in to recover your interview.",
    };
  }

  const parsed = statusRequestSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      error: "Invalid interview attempt.",
    };
  }

  const { interviewId, attemptId } = parsed.data;

  const documentId = `${user.id}_${attemptId}`;

  try {
    const status = await getFeedbackAttemptStatus({
      interviewId,
      attemptId,
    });

    if (!status.success) {
      return {
        success: false,
        error: status.error,
      };
    }

    if (
      status.status === "completed" &&
      status.feedbackId
    ) {
      return {
        success: true,
        feedbackId: status.feedbackId,
      };
    }

    if (status.status === "processing") {
      return {
        success: false,
        error: "Feedback is already being generated.",
      };
    }

    if (status.status !== "retryable") {
      return {
        success: false,
        error: "This interview attempt cannot be recovered.",
      };
    }

    const attempt = await db
      .collection("interviewAttempts")
      .doc(documentId)
      .get();

    const data = attempt.data();

    if (
      !attempt.exists ||
      !data ||
      data.userId !== user.id ||
      data.interviewId !== interviewId ||
      data.status === "deleted"
    ) {
      return {
        success: false,
        error: "Interview attempt not found or access denied.",
      };
    }

    const request = feedbackRequestSchema.safeParse({
      interviewId,
      attemptId,
      transcript: data.transcript,
      durationSeconds: data.durationSeconds,
    });

    if (!request.success) {
      return {
        success: false,
        error: "The saved interview transcript is invalid.",
      };
    }

    const validation = validateTranscript(
      request.data.transcript
    );

    if (!validation.valid) {
      return {
        success: false,
        error:
          validation.error ||
          "The saved transcript cannot be recovered.",
      };
    }

    return await processInterviewFeedback(
      request.data,
      user.id
    );
  } catch (error) {
    console.error(
      "Saved feedback recovery failed:",
      error instanceof Error
        ? error.name
        : "UnknownError"
    );

    return {
      success: false,
      error: "Unable to recover feedback. Please try again.",
    };
  }
}

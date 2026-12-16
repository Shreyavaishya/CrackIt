"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { isFeedbackProcessingLeaseActive } from "@/lib/feedback-recovery";

import { db } from "@/firebase/admin";
import { getCurrentUser } from "@/lib/actions/auth.action";
import { assertAccountWritable } from "@/lib/account-guard";

const documentIdSchema = z
  .string()
  .min(1)
  .max(256)
  .regex(/^[a-zA-Z0-9_-]+$/);

function refreshWorkspace() {
  revalidatePath("/dashboard");
  revalidatePath("/history");
  revalidatePath("/analytics");
}

export async function deleteInterview(interviewId: string) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return {
        success: false,
        error: "Please sign in.",
      } as const;
    }

    const parsed = documentIdSchema.safeParse(interviewId);

    if (!parsed.success) {
      return {
        success: false,
        error: "Invalid interview.",
      } as const;
    }

    const interviewRef = db
      .collection("interviews")
      .doc(parsed.data);

    const result = await db.runTransaction(async (tx) => {
      await assertAccountWritable(tx, user.id);
      const interview = await tx.get(interviewRef);

      if (
        !interview.exists ||
        interview.data()?.userId !== user.id
      ) {
        return "denied";
      }

      const attemptsQuery = db
        .collection("interviewAttempts")
        .where("userId", "==", user.id)
        .where("interviewId", "==", parsed.data)
        .limit(450);

      const feedbackQuery = db
        .collection("feedback")
        .where("userId", "==", user.id)
        .where("interviewId", "==", parsed.data)
        .limit(450);

      const [attempts, reports] = await Promise.all([
        tx.get(attemptsQuery),
        tx.get(feedbackQuery),
      ]);

      const generationRequestId =
        interview.data()?.generationRequestId;

      const generationRequestRef =
        typeof generationRequestId === "string" &&
        z.uuid().safeParse(generationRequestId).success
          ? db
              .collection("interviewGenerationRequests")
              .doc(`${user.id}_${generationRequestId}`)
          : null;

      const generationRequest = generationRequestRef
        ? await tx.get(generationRequestRef)
        : null;

      if (
        generationRequest?.exists &&
        (
          generationRequest.data()?.userId !== user.id ||
          generationRequest.data()?.interviewId !== parsed.data
        )
      ) {
        return "denied";
      }

      if (attempts.size + reports.size > 448) {
        return "too-large";
      }

      if (generationRequestRef) {
        tx.set(generationRequestRef, {
          userId: user.id,
          status: "deleted",
          deletedAt: new Date().toISOString(),
        });
      }

      for (const attempt of attempts.docs) {
        tx.delete(attempt.ref);
      }

      for (const report of reports.docs) {
        tx.delete(report.ref);
      }

      tx.delete(interviewRef);

      return "deleted";
    });

    if (result !== "deleted") {
      return {
        success: false,
        error:
          result === "too-large"
            ? "This interview contains too many records for automatic deletion. Please contact support."
            : "Interview not found or access denied.",
      } as const;
    }

    refreshWorkspace();

    revalidatePath(`/interview/${parsed.data}`);
    revalidatePath(`/interview/${parsed.data}/feedback`);

    return { success: true } as const;
  } catch (error) {
    console.error(
      "Interview deletion failed:",
      error instanceof Error ? error.name : "UnknownError"
    );

    return {
      success: false,
      error: "Unable to delete interview. Please try again.",
    } as const;
  }
}

export async function deleteInterviewAttempt(
  feedbackId: string
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return {
        success: false,
        error: "Please sign in.",
      } as const;
    }

    const parsed = documentIdSchema.safeParse(feedbackId);

    if (!parsed.success) {
      return {
        success: false,
        error: "Invalid interview attempt.",
      } as const;
    }

    const feedbackRef = db
      .collection("feedback")
      .doc(parsed.data);

    const result = await db.runTransaction(async (tx) => {
      await assertAccountWritable(tx, user.id);
      const feedback = await tx.get(feedbackRef);
      const data = feedback.data();

      if (
        !feedback.exists ||
        !data ||
        data.userId !== user.id ||
        typeof data.interviewId !== "string" ||
        !documentIdSchema.safeParse(data.interviewId).success
      ) {
        return null;
      }

      const interviewRef = db
        .collection("interviews")
        .doc(data.interviewId);

      const interview = await tx.get(interviewRef);

      if (
        !interview.exists ||
        interview.data()?.userId !== user.id
      ) {
        return null;
      }

      const attemptId =
        typeof data.attemptId === "string"
          ? data.attemptId
          : parsed.data;

      if (!documentIdSchema.safeParse(attemptId).success) {
        return null;
      }

      const attemptRef = db
        .collection("interviewAttempts")
        .doc(attemptId);

      const attempt = await tx.get(attemptRef);

      if (attempt.exists) {
        const attemptData = attempt.data();

        if (
          attemptData?.userId !== user.id ||
          attemptData?.interviewId !== data.interviewId
        ) {
          return null;
        }

      }

      // Replace the attempt with a minimal deletion marker.
      // This prevents stale requests from recreating deleted data.
      tx.set(attemptRef, {
        userId: user.id,
        interviewId: data.interviewId,
        status: "deleted",
        deletedAt: new Date().toISOString(),
      });

      tx.delete(feedbackRef);

      return data.interviewId as string;
    });

    if (!result) {
      return {
        success: false,
        error: "Interview attempt not found or access denied.",
      } as const;
    }

    refreshWorkspace();

    revalidatePath(`/interview/${result}`);
    revalidatePath(`/interview/${result}/feedback`);

    return { success: true } as const;
  } catch (error) {
    console.error(
      "Attempt deletion failed:",
      error instanceof Error ? error.name : "UnknownError"
    );

    return {
      success: false,
      error: "Unable to delete attempt. Please try again.",
    } as const;
  }
}


export async function deleteAllInterviews(
  confirmation: string
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return {
        success: false,
        error: "Please sign in.",
      } as const;
    }

    if (confirmation !== "DELETE HISTORY") {
      return {
        success: false,
        error: "Invalid deletion confirmation.",
      } as const;
    }

    const userRef = db.collection("users").doc(user.id);

    const result = await db.runTransaction(async (tx) => {
      await assertAccountWritable(tx, user.id);
      const account = await tx.get(userRef);
      const accountData = account.data();

      if (
        !account.exists ||
        accountData?.deletionStatus === "deleting" ||
        accountData?.deletionStatus === "deleted" ||
        accountData?.historyDeletionStatus === "deleting"
      ) {
        return "unavailable";
      }

      const historyVersion = accountData?.historyVersion ?? 0;

      if (
        !Number.isSafeInteger(historyVersion) ||
        historyVersion < 0 ||
        historyVersion >= Number.MAX_SAFE_INTEGER
      ) {
        return "unavailable";
      }

      const interviewsQuery = db
        .collection("interviews")
        .where("userId", "==", user.id)
        .limit(450);

      const attemptsQuery = db
        .collection("interviewAttempts")
        .where("userId", "==", user.id)
        .limit(450);

      const feedbackQuery = db
        .collection("feedback")
        .where("userId", "==", user.id)
        .limit(450);

      const generationRequestsQuery = db
        .collection("interviewGenerationRequests")
        .where("userId", "==", user.id)
        .where("status", "in", [
          "processing",
          "failed",
          "completed",
        ])
        .limit(450);

      const [interviews, attempts, reports, generationRequests] =
        await Promise.all([
          tx.get(interviewsQuery),
          tx.get(attemptsQuery),
          tx.get(feedbackQuery),
          tx.get(generationRequestsQuery),
        ]);

      const total =
        interviews.size +
        attempts.size +
        reports.size +
        generationRequests.size;

      // Keep the operation within a conservative
      // transaction write limit.
      if (total > 449) {
        return "too-large";
      }

      for (const interview of interviews.docs) {
        tx.delete(interview.ref);
      }

      for (const attempt of attempts.docs) {
        tx.delete(attempt.ref);
      }

      for (const report of reports.docs) {
        tx.delete(report.ref);
      }

      for (const request of generationRequests.docs) {
        tx.set(request.ref, {
          userId: user.id,
          status: "deleted",
          deletedAt: new Date().toISOString(),
        });
      }

      tx.update(userRef, {
        historyVersion: historyVersion + 1,
        historyDeletedAt: new Date().toISOString(),
      });

      return "deleted";
    });

    if (result !== "deleted") {
      return {
        success: false,
        error:
          result === "too-large"
            ? "Your history is too large for a single deletion. Please delete individual interviews first."
            : "Your account is currently unavailable.",
      } as const;
    }

    refreshWorkspace();

    revalidatePath("/settings");
    revalidatePath("/interview", "layout");

    return {
      success: true,
    } as const;
  } catch (error) {
    console.error(
      "History deletion failed:",
      error instanceof Error
        ? error.name
        : "UnknownError"
    );

    return {
      success: false,
      error: "Unable to delete interview history. Please try again.",
    } as const;
  }
}

export async function deletePendingInterviewAttempt(
  interviewId: string,
  attemptId: string
) {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return {
        success: false,
        error: "Please sign in.",
      } as const;
    }

    const parsedInterview =
      documentIdSchema.safeParse(interviewId);

    const parsedAttempt =
      z.uuid().safeParse(attemptId);

    if (
      !parsedInterview.success ||
      !parsedAttempt.success
    ) {
      return {
        success: false,
        error: "Invalid interview attempt.",
      } as const;
    }

    const recordId =
      `${user.id}_${parsedAttempt.data}`;

    const interviewRef = db
      .collection("interviews")
      .doc(parsedInterview.data);

    const attemptRef = db
      .collection("interviewAttempts")
      .doc(recordId);

    const feedbackRef = db
      .collection("feedback")
      .doc(recordId);

    const result = await db.runTransaction(
      async (tx) => {
        await assertAccountWritable(tx, user.id);

        const [interview, attempt, feedback] =
          await Promise.all([
            tx.get(interviewRef),
            tx.get(attemptRef),
            tx.get(feedbackRef),
          ]);

        const data = attempt.data();

        if (
          !interview.exists ||
          interview.data()?.userId !== user.id ||
          !attempt.exists ||
          !data ||
          data.userId !== user.id ||
          data.interviewId !== parsedInterview.data
        ) {
          return "denied";
        }

        if (
          feedback.exists ||
          data.status === "completed"
        ) {
          return "completed";
        }

        if (data.status === "deleted") {
          return "deleted";
        }

        if (
          data.status !== "failed" &&
          data.status !== "processing"
        ) {
          return "denied";
        }

        if (
          data.status === "processing" &&
          isFeedbackProcessingLeaseActive(
            data.updatedAt
          )
        ) {
          return "processing";
        }

        tx.set(attemptRef, {
          userId: user.id,
          interviewId: parsedInterview.data,
          status: "deleted",
          deletedAt: new Date().toISOString(),
        });

        return "deleted";
      }
    );

    if (result !== "deleted") {
      return {
        success: false,
        error:
          result === "processing"
            ? "Feedback is still processing. Please try again later."
            : result === "completed"
              ? "Feedback is complete. Refresh history to manage the report."
              : "Interview attempt not found or access denied.",
      } as const;
    }

    try {
      refreshWorkspace();

      revalidatePath(
        `/interview/${parsedInterview.data}`
      );

      revalidatePath(
        `/interview/${parsedInterview.data}/feedback`
      );
    } catch {
      console.error(
        "Pending attempt deleted, but cache refresh failed."
      );
    }

    return { success: true } as const;
  } catch (error) {
    console.error(
      "Pending attempt deletion failed:",
      error instanceof Error
        ? error.name
        : "UnknownError"
    );

    return {
      success: false,
      error: "Unable to delete saved attempt. Please try again.",
    } as const;
  }
}

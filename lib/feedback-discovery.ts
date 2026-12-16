import "server-only";

import { db } from "@/firebase/admin";
import { getCurrentUser } from "@/lib/actions/auth.action";
import { assertAccountWritable } from "@/lib/account-guard";
import { feedbackRequestSchema } from "@/lib/schemas/feedback";
import { validateTranscript } from "@/lib/transcript";
import {
  isFeedbackProcessingLeaseActive,
} from "@/lib/feedback-recovery";

export type PendingFeedbackAttempt = {
  attemptId: string;
  status: "processing" | "retryable";
  updatedAt: string;
};

export type FeedbackDiscoveryResult =
  | {
      success: true;
      attempt: PendingFeedbackAttempt | null;
    }
  | {
      success: false;
      error: string;
    };

export async function discoverPendingFeedback(
  interviewId: string
): Promise<FeedbackDiscoveryResult> {
  const user = await getCurrentUser();

  if (!user) {
    return {
      success: false,
      error: "Please sign in to recover your interview.",
    };
  }

  if (
    typeof interviewId !== "string" ||
    !/^[a-zA-Z0-9_-]{1,128}$/.test(interviewId)
  ) {
    return {
      success: false,
      error: "Invalid interview.",
    };
  }

  try {
    return await db.runTransaction(
      async (tx): Promise<FeedbackDiscoveryResult> => {
        await assertAccountWritable(tx, user.id);

        const interview = await tx.get(
          db.collection("interviews").doc(interviewId)
        );

        if (
          !interview.exists ||
          interview.data()?.userId !== user.id
        ) {
          return {
            success: false,
            error: "Interview not found or access denied.",
          };
        }

        const attempts = await tx.get(
          db.collection("interviewAttempts")
            .where("userId", "==", user.id)
            .where("interviewId", "==", interviewId)
            .where("status", "in", ["processing", "failed"])
            .select(
              "userId",
              "interviewId",
              "status",
              "updatedAt",
              "transcript",
              "durationSeconds"
            )
        );

        const prefix = `${user.id}_`;
        const now = Date.now();

        let latest: PendingFeedbackAttempt | null = null;
        let latestTimestamp = -Infinity;

        for (const document of attempts.docs) {
          const data = document.data();

          if (
            data.userId !== user.id ||
            data.interviewId !== interviewId ||
            !document.id.startsWith(prefix) ||
            (
              data.status !== "processing" &&
              data.status !== "failed"
            )
          ) {
            continue;
          }

          const attemptId = document.id.slice(prefix.length);

          const parsed = feedbackRequestSchema.safeParse({
            interviewId,
            attemptId,
            transcript: data.transcript,
            durationSeconds: data.durationSeconds,
          });

          if (
            !parsed.success ||
            !validateTranscript(parsed.data.transcript).valid
          ) {
            continue;
          }

          const timestamp =
            typeof data.updatedAt === "string"
              ? Date.parse(data.updatedAt)
              : NaN;

          if (
            !Number.isFinite(timestamp) ||
            timestamp > now
          ) {
            continue;
          }

          const status =
            data.status === "processing" &&
            isFeedbackProcessingLeaseActive(
              data.updatedAt,
              now
            )
              ? "processing"
              : "retryable";

          if (
            latest === null ||
            timestamp > latestTimestamp ||
            (
              timestamp === latestTimestamp &&
              attemptId > latest.attemptId
            )
          ) {
            latestTimestamp = timestamp;

            latest = {
              attemptId,
              status,
              updatedAt: data.updatedAt,
            };
          }
        }

        return {
          success: true,
          attempt: latest,
        };
      }
    );
  } catch {
    console.error("Pending feedback discovery failed.");

    return {
      success: false,
      error: "Unable to check for saved interview attempts.",
    };
  }
}

export type PendingHistoryAttempt = PendingFeedbackAttempt & {
  interviewId: string;
  durationSeconds: number;
};

export type BulkFeedbackDiscoveryResult =
  | {
      success: true;
      attempts: Map<string, PendingFeedbackAttempt>;
      allAttempts: PendingHistoryAttempt[];
    }
  | {
      success: false;
      error: string;
    };

export async function discoverPendingFeedbackForInterviews(
  interviewIds: readonly string[]
): Promise<BulkFeedbackDiscoveryResult> {
  try {
    const user = await getCurrentUser();

    if (!user) {
      return {
        success: false,
        error: "Authentication required.",
      };
    }

    const requestedIds = new Set(
      interviewIds.filter(
        (id) => /^[a-zA-Z0-9_-]{1,128}$/.test(id)
      )
    );

    if (requestedIds.size === 0) {
      return {
        success: true,
        attempts: new Map(),
            allAttempts: [],
      };
    }

    return await db.runTransaction(
      async (tx): Promise<BulkFeedbackDiscoveryResult> => {
        await assertAccountWritable(tx, user.id);

        const interviews = await tx.get(
          db.collection("interviews")
            .where("userId", "==", user.id)
            .select("userId")
        );

        const ownedIds = new Set(
          interviews.docs
            .filter(
              (doc) =>
                requestedIds.has(doc.id) &&
                doc.data().userId === user.id
            )
            .map((doc) => doc.id)
        );

        if (ownedIds.size === 0) {
          return {
            success: true,
            attempts: new Map(),
            allAttempts: [],
          };
        }

        const snapshot = await tx.get(
          db.collection("interviewAttempts")
            .where("userId", "==", user.id)
            .where("status", "in", ["processing", "failed"])
            .select(
              "userId",
              "interviewId",
              "status",
              "updatedAt",
              "transcript",
              "durationSeconds"
            )
        );

        const attempts = new Map<
          string,
          PendingFeedbackAttempt
        >();

        const allAttempts: PendingHistoryAttempt[] = [];

        const prefix = `${user.id}_`;
        const now = Date.now();

        for (const document of snapshot.docs) {
          const data = document.data();

          if (
            data.userId !== user.id ||
            typeof data.interviewId !== "string" ||
            !ownedIds.has(data.interviewId) ||
            !document.id.startsWith(prefix) ||
            (
              data.status !== "processing" &&
              data.status !== "failed"
            )
          ) {
            continue;
          }

          const attemptId = document.id.slice(prefix.length);

          const parsed = feedbackRequestSchema.safeParse({
            interviewId: data.interviewId,
            attemptId,
            transcript: data.transcript,
            durationSeconds: data.durationSeconds,
          });

          if (
            !parsed.success ||
            !validateTranscript(parsed.data.transcript).valid
          ) {
            continue;
          }

          const timestamp =
            typeof data.updatedAt === "string"
              ? Date.parse(data.updatedAt)
              : NaN;

          if (
            !Number.isFinite(timestamp) ||
            timestamp > now
          ) {
            continue;
          }

          const status =
            data.status === "processing" &&
            isFeedbackProcessingLeaseActive(
              data.updatedAt,
              now
            )
              ? "processing"
              : "retryable";

          allAttempts.push({
            interviewId: data.interviewId,
            attemptId,
            status,
            updatedAt: data.updatedAt,
            durationSeconds: parsed.data.durationSeconds,
          });

          const existing = attempts.get(data.interviewId);

          if (existing) {
            const existingTimestamp = Date.parse(
              existing.updatedAt
            );

            if (
              timestamp < existingTimestamp ||
              (
                timestamp === existingTimestamp &&
                attemptId <= existing.attemptId
              )
            ) {
              continue;
            }
          }

          attempts.set(data.interviewId, {
            attemptId,
            status,
            updatedAt: data.updatedAt,
          });
        }

        allAttempts.sort(
          (a, b) =>
            Date.parse(b.updatedAt) -
              Date.parse(a.updatedAt) ||
            b.attemptId.localeCompare(a.attemptId)
        );

        return {
          success: true,
          attempts,
          allAttempts,
        };
      }
    );
  } catch {
    console.error("Bulk feedback discovery failed.");

    return {
      success: false,
      error: "Unable to check saved feedback attempts.",
    };
  }
}
